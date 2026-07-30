import json
import os
import re
import shutil
import subprocess
from pathlib import Path

import click

TEMPLATES_DIR = Path(__file__).resolve().parent.parent / "templates_next"

# create-next-app / Next.js floor (matches "engines" written into package.json)
MIN_NODE = (20, 9, 0)


def _parse_node_version(raw: str):
    """'v20.19.5' -> (20, 19, 5), or None if unparseable."""
    match = re.match(r"v?(\d+)\.(\d+)\.(\d+)", raw.strip())
    return tuple(int(g) for g in match.groups()) if match else None


def _node_version(node_bin: str = "node"):
    try:
        out = subprocess.run(
            [node_bin, "-v"], capture_output=True, text=True, check=True
        ).stdout
    except (OSError, subprocess.CalledProcessError):
        return None
    return _parse_node_version(out)

# Names that would shadow Frappe/bench routes or break serving
RESERVED_NAMES = {
    "api",
    "app",
    "assets",
    "desk",
    "files",
    "login",
    "private",
    "public",
    "socket.io",
    "templates",
    "www",
}

NAME_PATTERN = re.compile(r"^[a-z][a-z0-9_-]*$")

SHADCN_COMPONENTS = [
    "button",
    "card",
    "input",
    "label",
    "table",
    "badge",
    "avatar",
    "separator",
    "dropdown-menu",
    "tooltip",
    "skeleton",
    "sonner",
    "sheet",
    "dialog",
    "checkbox",
]


class NextSPAGenerator:
    """Scaffolds a Next.js (App Router, TypeScript, Tailwind v4, shadcn/ui)
    frontend inside a Frappe app and wires it to the Frappe backend."""

    def __init__(
        self,
        spa_name: str,
        app: str,
        with_example: bool = True,
        serving: str = "static",
    ):
        self.spa_name = spa_name
        self.app = app
        self.with_example = with_example
        self.serving = serving
        self.app_path = Path("../apps") / app
        self.spa_path: Path = self.app_path / spa_name
        self.env = os.environ.copy()

        # Bench ports for the dev proxy / realtime socket (cwd is the
        # sites dir). Frappe defaults when the bench doesn't override.
        config_path = Path("common_site_config.json")
        config = (
            json.loads(config_path.read_text()) if config_path.exists() else {}
        )
        self.web_port = config.get("webserver_port", 8000)
        self.socket_port = config.get("socketio_port", 9000)

        self.validate()
        self.resolve_node()

    def validate(self):
        if self.spa_name == self.app:
            click.echo("Frontend name must not be the same as app name", err=True)
            exit(1)

        if not NAME_PATTERN.match(self.spa_name):
            click.echo(
                f"Invalid name '{self.spa_name}': use lowercase letters, "
                "digits, '-' or '_', starting with a letter "
                "(it becomes the URL: /<name>)",
                err=True,
            )
            exit(1)

        if self.spa_name in RESERVED_NAMES:
            click.echo(
                f"'{self.spa_name}' is a reserved Frappe route — pick another "
                "name (e.g. shop, crm, portal2)",
                err=True,
            )
            exit(1)

        if not self.app_path.exists():
            click.echo(f"App directory not found: {self.app_path}", err=True)
            exit(1)

        if self.spa_path.exists():
            click.echo(f"{self.spa_path} already exists, aborting.", err=True)
            exit(1)

        if not TEMPLATES_DIR.exists():
            click.echo(f"Templates dir missing: {TEMPLATES_DIR}", err=True)
            exit(1)

    def resolve_node(self):
        """Ensure Node >= 20.9 for every subprocess this generator spawns.

        If the Node on PATH is too old, fall back to the newest suitable
        version installed under nvm by prepending its bin dir to PATH.
        Only errors out when no usable Node exists anywhere."""
        current = _node_version()
        if current and current >= MIN_NODE:
            return

        found = "v" + ".".join(map(str, current)) if current else "none"

        nvm_node_dir = (
            Path(self.env.get("NVM_DIR", Path.home() / ".nvm"))
            / "versions"
            / "node"
        )
        candidates = []
        if nvm_node_dir.is_dir():
            for entry in nvm_node_dir.iterdir():
                version = _parse_node_version(entry.name)
                if (
                    version
                    and version >= MIN_NODE
                    and (entry / "bin" / "node").is_file()
                ):
                    candidates.append((version, entry / "bin"))

        if candidates:
            version, bin_dir = max(candidates)
            self.env["PATH"] = f"{bin_dir}{os.pathsep}{self.env['PATH']}"
            click.echo(
                f"⬆️  Node on PATH is {found} (need >= 20.9) — using nvm's "
                f"Node v{'.'.join(map(str, version))} from {bin_dir}"
            )
            return

        click.echo(
            f"Node >= 20.9 is required, but found {found} and no suitable "
            "version under nvm.\nFix with:\n"
            "  nvm install 20 && nvm use 20\n"
            "or if nvm itself is missing:\n"
            "  curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/"
            "v0.40.1/install.sh | bash\n"
            "then restart your terminal and re-run this command.",
            err=True,
        )
        exit(1)

    # ------------------------------------------------------------------ #
    def generate(self):
        click.echo("⚡ Scaffolding Next.js app (create-next-app)...")
        self.create_next_app()

        click.echo("📦 Installing Frappe integration dependencies...")
        self.install_dependencies()

        click.echo("🎨 Initializing shadcn/ui...")
        self.setup_shadcn()

        click.echo("🔗 Applying Frappe integration templates...")
        self.apply_templates()

        click.echo("🛠  Patching package.json scripts...")
        self.patch_spa_package_json()
        spas = self.patch_root_package_json()

        click.echo("🏠 Updating website home page...")
        self.maybe_set_home_page(spas)

        click.echo("🔀 Routing Frappe's default pages to the SPA...")
        self.patch_hooks_redirects()

        prod_note = (
            "yarn build (exports into your app's public/ and www/)"
            if self.serving == "static"
            else "yarn build && yarn start (Node server on :3000 — "
            "see README for nginx routing)"
        )
        click.echo(
            click.style("\n✅ Done!", fg="green")
            + f"\n\ncd {self.spa_path.resolve()} && yarn dev"
            + f"\n→ dev server: http://localhost:8080/{self.spa_name}"
            + f"\n→ production: {prod_note}"
        )
        if self.serving == "static":
            click.echo(
                "Note: deep links only work for statically exported routes "
                "(see README: generateStaticParams)."
            )

    # ------------------------------------------------------------------ #
    def create_next_app(self):
        subprocess.run(
            [
                "npx",
                "create-next-app@latest",
                self.spa_name,
                "--typescript",
                "--tailwind",
                "--eslint",
                "--app",
                "--src-dir",
                "--turbopack",
                "--import-alias",
                "@/*",
                "--use-yarn",
                "--yes",
            ],
            cwd=self.app_path,
            check=True,
            env=self.env,
        )

    def install_dependencies(self):
        subprocess.run(
            ["yarn", "add", "frappe-react-sdk", "socket.io-client", "motion", "next-themes"],
            cwd=self.spa_path,
            check=True,
            env=self.env,
        )
        # Typography plugin for rendered Blog Post HTML
        subprocess.run(
            ["yarn", "add", "-D", "@tailwindcss/typography"],
            cwd=self.spa_path,
            check=True,
            env=self.env,
        )

    def setup_shadcn(self):
        # The starter templates use Radix idioms (asChild on Button and
        # the Dropdown/Sheet triggers). shadcn CLI 4.x defaults to Base UI
        # ("base-nova" style, no asChild), so pin the Radix library.
        # Flags drift between CLI majors — try newest first:
        #   4.13+: --base radix --preset nova (interactive preset prompt
        #          added in 4.13; without the flag, init hangs/aborts)
        #   4.x:   --base radix
        #   2-3x:  --base-color neutral (radix was the only library)
        attempts = [
            ["npx", "shadcn@latest", "init", "--yes",
             "--base", "radix", "--preset", "nova"],
            ["npx", "shadcn@latest", "init", "--yes", "--base", "radix"],
            ["npx", "shadcn@latest", "init", "--yes", "--base-color", "neutral"],
        ]
        for i, cmd in enumerate(attempts):
            try:
                subprocess.run(cmd, cwd=self.spa_path, check=True, env=self.env)
            except subprocess.CalledProcessError:
                if i == len(attempts) - 1:
                    raise
                continue
            # A CLI that exits 0 after an aborted prompt leaves no config —
            # treat that as failure and try the next flag combination.
            if (self.spa_path / "components.json").exists():
                break
        else:
            click.echo(
                "shadcn init did not produce components.json — run "
                f"'npx shadcn@latest init' manually in {self.spa_path}",
                err=True,
            )
            exit(1)
        subprocess.run(
            ["npx", "shadcn@latest", "add", "--yes", "--overwrite"]
            + SHADCN_COMPONENTS,
            cwd=self.spa_path,
            check=True,
            env=self.env,
        )

    # ------------------------------------------------------------------ #
    def apply_templates(self):
        """Copy template files into the SPA, replacing placeholders."""
        for src in TEMPLATES_DIR.rglob("*"):
            if src.is_dir():
                continue

            rel = src.relative_to(TEMPLATES_DIR)

            # Variants and backend files are applied explicitly below
            if "_variants" in rel.parts or "_backend" in rel.parts:
                continue

            # Skip example pages if not wanted
            example_parts = {"blog"}
            if not self.with_example and example_parts & set(rel.parts):
                continue

            # Standalone mode: no static-export copy step
            if self.serving == "standalone" and "scripts" in rel.parts:
                continue

            dest = self.spa_path / rel
            dest.parent.mkdir(parents=True, exist_ok=True)

            content = src.read_text()
            content = content.replace("__APP__", self.app)
            content = content.replace("__SPA__", self.spa_name)
            content = content.replace("__WEB_PORT__", str(self.web_port))
            content = content.replace("__SOCKET_PORT__", str(self.socket_port))
            dest.write_text(content)

        # Enable the typography plugin (Tailwind v4 @plugin directive)
        globals_css = self.spa_path / "src/app/globals.css"
        if globals_css.exists():
            css = globals_css.read_text()
            if "@tailwindcss/typography" not in css:
                css = css.replace(
                    '@import "tailwindcss";',
                    '@import "tailwindcss";\n@plugin "@tailwindcss/typography";',
                    1,
                )
            # shadcn's nova preset emits a self-referencing
            # `--font-sans: var(--font-sans)` — the variable resolves to
            # nothing and the whole app falls back to Times. Point it at
            # the Geist variable that create-next-app's layout defines.
            css = css.replace(
                "--font-sans: var(--font-sans);",
                "--font-sans: var(--font-geist-sans);",
            ).replace(
                "--font-heading: var(--font-sans);",
                "--font-heading: var(--font-geist-sans);",
            )
            # Brand palette overrides (win the cascade by coming last)
            brand_css = TEMPLATES_DIR / "_variants" / "brand-theme.css"
            if brand_css.exists() and "Brand theme" not in css:
                css += brand_css.read_text()
            globals_css.write_text(css)

        # Guest API for Website Settings (branding/navigation) — lives in
        # the host app's module so the SPA works without doppio_next
        # installed on the site. Never overwrite user modifications.
        backend_src = TEMPLATES_DIR / "_backend" / "website_api.py"
        backend_dest = self.app_path / self.app / "website_api.py"
        if backend_src.exists() and not backend_dest.exists():
            content = backend_src.read_text()
            content = content.replace("__APP__", self.app)
            content = content.replace("__SPA__", self.spa_name)
            content = content.replace("__WEB_PORT__", str(self.web_port))
            content = content.replace("__SOCKET_PORT__", str(self.socket_port))
            backend_dest.write_text(content)

        # Serving-mode variant of next.config.ts
        if self.serving == "standalone":
            variant = TEMPLATES_DIR / "_variants" / "next.config.standalone.ts"
            content = variant.read_text()
            content = content.replace("__APP__", self.app)
            content = content.replace("__SPA__", self.spa_name)
            content = content.replace("__WEB_PORT__", str(self.web_port))
            content = content.replace("__SOCKET_PORT__", str(self.socket_port))
            (self.spa_path / "next.config.ts").write_text(content)

        # Add appAsset helper to utils.ts (created by shadcn, needs this function)
        utils_path = self.spa_path / "src/lib/utils.ts"
        if utils_path.exists():
            content = utils_path.read_text()
            if "appAsset" not in content:
                app_asset_fn = f'''

/** URL of a static image shipped in {self.spa_name}/public/images — the export is
 *  served by Frappe from /assets, while `next dev` serves it under the
 *  /{self.spa_name} basePath. */
export function appAsset(name: string): string {{
  return process.env.NODE_ENV === "production"
    ? `/assets/{self.app}/{self.spa_name}/images/${{name}}`
    : `/{self.spa_name}/images/${{name}}`;
}}
'''
                content += app_asset_fn
                utils_path.write_text(content)

    def patch_spa_package_json(self):
        package_json_path = self.spa_path / "package.json"
        data = json.loads(package_json_path.read_text())

        # Node 20.9 is Next.js's floor and ships with Frappe v15 benches;
        # v16 benches (Node 24) satisfy it too.
        data["engines"] = {"node": ">=20.9", "yarn": ">=1.22"}

        data["scripts"]["dev"] = "next dev -p 8080"
        if self.serving == "static":
            data["scripts"]["build"] = (
                "next build && node scripts/copy-export.mjs"
            )
        else:
            data["scripts"]["build"] = "next build"
            data["scripts"]["start"] = "next start -p 3000"

        package_json_path.write_text(json.dumps(data, indent=2) + "\n")

    def patch_root_package_json(self):
        """Wire dev/build/postinstall into the host app's root package.json
        so `bench build` picks every frontend up.

        Supports multiple SPAs per app (e.g. shop + crm): each gets
        namespaced scripts (build:shop, dev:crm, ...), and the aggregate
        `build`/`postinstall` scripts chain all of them. `dev` points at
        the most recently scaffolded SPA (run `yarn dev:<name>` for others —
        each dev server needs its own port anyway).
        """
        root_package_json = self.app_path / "package.json"

        if not root_package_json.exists():
            subprocess.run(["npm", "init", "--yes"], cwd=self.app_path, check=True, env=self.env)

        data = json.loads(root_package_json.read_text())
        scripts = data.setdefault("scripts", {})

        scripts[f"dev:{self.spa_name}"] = f"cd {self.spa_name} && yarn dev"
        scripts[f"build:{self.spa_name}"] = f"cd {self.spa_name} && yarn build"
        scripts[f"postinstall:{self.spa_name}"] = (
            f"cd {self.spa_name} && yarn install"
        )

        spas = sorted(
            key.split(":", 1)[1]
            for key in scripts
            if key.startswith("build:")
        )
        scripts["build"] = " && ".join(f"yarn build:{s}" for s in spas)
        scripts["postinstall"] = " && ".join(
            f"yarn postinstall:{s}" for s in spas
        )
        scripts["dev"] = f"yarn dev:{self.spa_name}"

        root_package_json.write_text(json.dumps(data, indent=2) + "\n")
        return spas

    HOOK_REDIRECT_MARKER = "# --- doppio_next website redirects"

    def patch_hooks_redirects(self):
        """Append website_redirects to the host app's hooks.py so
        Frappe's default /login, /update-password, /about and /contact
        pages route to the SPA on every site the app is installed on.
        Skipped when the marker is already present (e.g. second SPA)."""
        hooks_path = self.app_path / self.app / "hooks.py"
        if not hooks_path.exists():
            click.echo(f"hooks.py not found at {hooks_path}, skipping")
            return
        content = hooks_path.read_text()
        if self.HOOK_REDIRECT_MARKER in content:
            click.echo("website_redirects already present in hooks.py")
            return
        block = f"""

{self.HOOK_REDIRECT_MARKER} — Frappe's default pages live in the SPA now.
# Done in before_request (not website_redirects): redirect rules cache
# by bare path and drop query strings, and Frappe v15 has no
# forward_query_parameters — this preserves ?key= / ?redirect-to= on
# every version. Guarded merges keep any existing hooks intact.
_prev_before_request = globals().get("before_request")
before_request = (
    [_prev_before_request]
    if isinstance(_prev_before_request, str)
    else list(_prev_before_request or [])
) + ["{self.app}.website_api.spa_redirects"]

# Configure each site on install: Adi Settings fields + website home page.
_prev_after_install = globals().get("after_install")
after_install = (
    [_prev_after_install]
    if isinstance(_prev_after_install, str)
    else list(_prev_after_install or [])
) + ["{self.app}.website_api.on_app_install"]
"""
        hooks_path.write_text(content + block)
        click.echo(f"website_redirects appended to {hooks_path}")

    def maybe_set_home_page(self, spas):
        """Point Website Settings.home_page at the SPA on the bench's
        current site — but only when this is the app's only SPA, so a
        second scaffold never silently steals the home page. Best
        effort: scaffolding still succeeds without a usable site."""
        if len(spas) > 1:
            click.echo(
                f"App has multiple SPAs ({', '.join(spas)}) — leaving "
                "Website Settings home_page unchanged. Change it under "
                "Desk → Website Settings if needed."
            )
            return

        site = None
        currentsite = Path("currentsite.txt")  # cwd is the sites dir
        if currentsite.exists():
            site = currentsite.read_text().strip() or None
        if not site:
            config = Path("common_site_config.json")
            if config.exists():
                site = json.loads(config.read_text()).get("default_site")
        if not site:
            click.echo(
                "No default site found (bench use <site> to set one) — "
                f"set '{self.spa_name}' as Home Page under Desk → "
                "Website Settings."
            )
            return

        try:
            import frappe

            frappe.init(site=site)
            frappe.connect()
            try:
                if self.app not in frappe.get_installed_apps():
                    click.echo(
                        f"{self.app} is not installed on {site} yet — the "
                        "after_install hook will configure the site "
                        f"(home page + Adi Settings) when you run: bench "
                        f"--site {site} install-app {self.app}"
                    )
                    return
                frappe.get_attr(
                    f"{self.app}.website_api.setup_website_defaults"
                )()
                frappe.db.commit()
                click.echo(
                    f"Site {site} configured: Adi Settings fields created, "
                    f"home_page -> '{self.spa_name}' (when it was unset)"
                )
            finally:
                frappe.destroy()
        except Exception as e:
            click.echo(
                f"Could not update Website Settings on {site} ({e}) — set "
                "it manually under Desk → Website Settings."
            )
