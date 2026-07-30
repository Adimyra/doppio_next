import re

import frappe
from frappe import _
from frappe.rate_limiter import rate_limit
from frappe.utils import escape_html, random_string


@frappe.whitelist(allow_guest=True)
def get_website_settings():
    """Public subset of Website Settings for the gbs SPA.

    Guests cannot read the Website Settings doc directly, so expose
    only the branding/navigation fields the frontend needs.
    """
    ws = frappe.get_cached_doc("Website Settings")

    def items(rows):
        return [
            {
                "label": row.label,
                "url": row.url,
                "parent_label": row.parent_label,
                "right": row.right,
                "open_in_new_tab": row.open_in_new_tab,
            }
            for row in rows
        ]

    return {
        "app_name": ws.app_name,
        "title_prefix": ws.get("title_prefix"),
        "banner_html": ws.get("banner_html"),
        "show_account_deletion_link": ws.get("show_account_deletion_link"),
        "app_logo": ws.app_logo,
        "banner_image": ws.banner_image,
        # custom branding fields (may not exist before first migrate)
        "navbar_logo": ws.get("navbar_logo"),
        "hide_footer_app_name": ws.get("hide_footer_app_name"),
        "favicon": ws.favicon,
        "disable_signup": ws.disable_signup,
        # what the login field accepts besides email (System Settings)
        "login_with_username": frappe.utils.cint(
            frappe.db.get_system_setting("allow_login_using_user_name")
        ),
        "login_with_mobile": frappe.utils.cint(
            frappe.db.get_system_setting("allow_login_using_mobile_number")
        ),
        # not present on older Frappe versions
        "hide_login": ws.get("hide_login"),
        "show_footer_on_login": ws.get("show_footer_on_login"),
        "hide_footer_signup": ws.get("hide_footer_signup"),
        "navbar_search": ws.get("navbar_search"),
        "copyright": ws.copyright,
        "address": ws.address,
        # not present on older Frappe versions
        "footer_logo": ws.get("footer_logo"),
        "footer_powered": ws.get("footer_powered"),
        # custom fields from the Adi Settings tab (may not exist yet)
        "default_website_theme": ws.get("default_website_theme"),
        "homepage_design": ws.get("homepage_design"),
        "homepage_title": ws.get("homepage_title"),
        "homepage_tagline": ws.get("homepage_tagline"),
        "homepage_cta_label": ws.get("homepage_cta_label"),
        "homepage_cta_url": ws.get("homepage_cta_url"),
        "call_to_action": ws.get("call_to_action"),
        "call_to_action_url": ws.get("call_to_action_url"),
        "navbar_style": ws.get("navbar_style"),
        "navbar_color": ws.get("navbar_color"),
        "navbar_gradient_from": ws.get("navbar_gradient_from"),
        "navbar_gradient_to": ws.get("navbar_gradient_to"),
        "navbar_text": ws.get("navbar_text"),
        "navbar_dark_bg": ws.get("navbar_dark_bg"),
        "footer_dark_bg": ws.get("footer_dark_bg"),
        "footer_color": ws.get("footer_color"),
        "contact_email": ws.get("contact_email"),
        "footer_contact_text": ws.get("footer_contact_text"),
        "brand_primary_color": ws.get("brand_primary_color"),
        "brand_secondary_color": ws.get("brand_secondary_color"),
        # from AdiWebstore Settings (storefront)
        "checkout_note": _webstore("checkout_note"),
        "show_cart_icon": _webstore_flag("show_cart_icon", 1),
        "ask_mobile_number": _webstore_flag("ask_mobile_number", 1),
        "ask_mobile_interval": _webstore_flag("ask_mobile_interval", 1),
        "show_language_switcher": _webstore_flag("show_language_switcher", 1),
        "default_language": _webstore("default_language", "English"),
        "enable_deal_floating_widget": _webstore_flag(
            "enable_deal_floating_widget", 1
        ),
        "deal_widget_position": _webstore("deal_widget_position", "Middle Right"),
        "show_deal_pill": _webstore_flag("show_deal_pill", 1),
        "show_wishlist_pill": _webstore_flag("show_wishlist_pill", 1),
        "show_cart_pill": _webstore_flag("show_cart_pill", 1),
        "show_custom_pill": _webstore_flag("show_custom_pill", 0),
        "custom_pill_icon": _webstore("custom_pill_icon", "WhatsApp"),
        "custom_pill_label": _webstore("custom_pill_label"),
        "custom_pill_url": _webstore("custom_pill_url"),
        "require_terms": ws.get("require_terms"),
        "terms_content": ws.get("terms_content"),
        # SEO (AdiWebstore Settings → SEO tab)
        "seo_title": _webstore("seo_title"),
        "seo_description": _webstore("seo_description"),
        "seo_keywords": _webstore("seo_keywords"),
        "seo_og_image": _webstore("seo_og_image"),
        "site_url": frappe.utils.get_url(),
        "top_bar_items": items(ws.top_bar_items),
        "footer_items": items(ws.footer_items),
        # from AdiWebstore Settings → Footer
        "social_links": _social_links(),
        **_webshop_display_settings(),
    }


def _webshop_display_settings():
    """Webshop Settings' Display Settings tab, mapped 1:1 onto the SPA
    so every page (shop, product, cart, header) reads the same admin
    toggles Desk already shows under Webshop Settings -> Display
    Settings, instead of hard-coding storefront behaviour."""
    wss = frappe.get_cached_doc("Webshop Settings")
    return {
        "hide_variants": wss.get("hide_variants"),
        "enable_variants": wss.get("enable_variants"),
        "show_price": wss.get("show_price"),
        "hide_price_for_guest": wss.get("hide_price_for_guest"),
        "login_required_to_view_products": wss.get(
            "login_required_to_view_products"
        ),
        "show_stock_availability": wss.get("show_stock_availability"),
        "show_quantity_in_website": wss.get("show_quantity_in_website"),
        "allow_items_not_in_stock": wss.get("allow_items_not_in_stock"),
        "show_apply_coupon_code_in_website": wss.get(
            "show_apply_coupon_code_in_website"
        ),
        "show_contact_us_button": wss.get("show_contact_us_button"),
        "show_attachments": wss.get("show_attachments"),
        "enable_wishlist": wss.get("enable_wishlist"),
        "enable_reviews": wss.get("enable_reviews"),
        "enable_recommendations": wss.get("enable_recommendations"),
    }


@frappe.whitelist(allow_guest=True)
def get_about_settings():
    """Content for the /about page from Frappe's About Us Settings —
    returns None when empty/disabled so the SPA uses its built-in copy."""
    try:
        about = frappe.get_cached_doc("About Us Settings")
    except Exception:
        return None
    if about.get("is_disabled"):
        return None
    has_content = (
        about.get("page_title")
        or about.get("company_introduction")
        or about.company_history
        or about.team_members
    )
    if not has_content:
        return None
    return {
        "page_title": about.get("page_title"),
        "company_introduction": about.get("company_introduction"),
        "company_history_heading": about.get("company_history_heading"),
        "company_history": [
            {"year": row.year, "highlight": row.highlight}
            for row in about.company_history
        ],
        "team_members_heading": about.get("team_members_heading"),
        "team_members_subtitle": about.get("team_members_subtitle"),
        "team_members": [
            {
                "full_name": row.full_name,
                "image_link": row.get("image_link"),
                "bio": row.bio,
            }
            for row in about.team_members
        ],
        "footer": about.get("footer"),
    }


@frappe.whitelist(allow_guest=True)
def get_contact_settings():
    """Content for the /contact page from Frappe's Contact Us Settings —
    None when empty/disabled so the SPA uses its built-in copy. The form
    submits through submit_contact_message() below (forwards to
    forward_to_email, replies with the branded template)."""
    try:
        contact = frappe.get_cached_doc("Contact Us Settings")
    except Exception:
        return None
    if contact.get("is_disabled"):
        return None
    if not (
        contact.get("heading")
        or contact.get("email_id")
        or contact.get("phone")
        or contact.get("address_line1")
    ):
        return None
    address_lines = [
        line.strip(" ,")
        for line in (
            contact.get("address_title"),
            contact.get("address_line1"),
            contact.get("address_line2"),
        )
        if line and line.strip(" ,")
    ]
    locality = " ".join(
        part
        for part in (
            contact.get("city"),
            contact.get("state"),
            contact.get("pincode"),
        )
        if part
    )
    if locality:
        address_lines.append(locality)
    if contact.get("country"):
        address_lines.append(contact.get("country"))
    return {
        "heading": contact.get("heading"),
        "introduction": contact.get("introduction"),
        "query_options": [
            option.strip()
            for option in (contact.get("query_options") or "").split("\n")
            if option.strip()
        ],
        "address_lines": address_lines,
        "phone": contact.get("phone"),
        "email_id": contact.get("email_id"),
    }


def _log_contact_reply(reference_name, recipient_email, subject, content):
    """frappe.sendmail(..., reference_doctype=..., reference_name=...)
    only tags the Email Queue entry — it does NOT create a Communication
    record by itself. Insert one explicitly so the admin panel's thread
    view (and Desk's own timeline, if anyone looks there) actually shows
    every reply sent about this query."""
    frappe.get_doc(
        {
            "doctype": "Communication",
            "communication_type": "Communication",
            "communication_medium": "Email",
            "sent_or_received": "Sent",
            "reference_doctype": "Contact Query",
            "reference_name": reference_name,
            "recipients": recipient_email,
            "subject": subject,
            "content": content,
            "status": "Linked",
        }
    ).insert(ignore_permissions=True)


WEBSITE_LEAD_SOURCE = "Website Contact Form"


def _create_lead_for_contact_query(doc, phone):
    """A Lead per query, so the sales team can follow up beyond just
    the one-off email reply (call, quote, assign an owner, convert to
    Customer...) — the standard Frappe CRM pipeline. Never allowed to
    break the actual contact submission if it fails for any reason."""
    try:
        if not frappe.db.exists("Lead Source", WEBSITE_LEAD_SOURCE):
            frappe.get_doc(
                {"doctype": "Lead Source", "source_name": WEBSITE_LEAD_SOURCE}
            ).insert(ignore_permissions=True)

        lead = frappe.get_doc(
            {
                "doctype": "Lead",
                "lead_name": doc.sender_name or doc.sender_email,
                "email_id": doc.sender_email,
                "mobile_no": (phone or "").strip() or None,
                "source": WEBSITE_LEAD_SOURCE,
                "status": "Lead",
            }
        )
        lead.append(
            "notes",
            {"note": f"<p><strong>{doc.subject}</strong></p><p>{doc.message}</p>"},
        )
        lead.insert(ignore_permissions=True)
        frappe.db.set_value("Contact Query", doc.name, "lead", lead.name)
    except Exception:
        frappe.log_error(
            title="Contact Query: could not create Lead",
            message=frappe.get_traceback(),
        )


@frappe.whitelist(allow_guest=True)
@rate_limit(limit=1000, seconds=60 * 60)
def submit_contact_message(
    sender, message, name=None, subject="Website Query", query_type=None, phone=None
):
    """The /contact page's real submit handler. Saves the query as a
    "Contact Query" doc (visible + repliable from the admin panel),
    creates a CRM Lead linked to it for further follow-up, then — same
    Contact Us Settings forwarding/auto-reply Frappe's core
    frappe.www.contact.send_message does, but fixed to actually send:
    core queues both emails with the scheduler's default (now=False)
    and never sets a reference, so they can sit in the Email Queue
    forever if nothing is running the scheduler tick. Sends both
    immediately instead, linked to the Contact Query (so every email —
    forward, auto-reply, and later admin replies — ends up threaded on
    the same document), and replies with our branded template."""
    from contextlib import suppress

    from frappe.utils import validate_email_address

    contact_settings = frappe.get_doc("Contact Us Settings", "Contact Us Settings")
    # .get(), not a direct attribute — "is_disabled" isn't present on
    # every Frappe version's Contact Us Settings doctype, and a direct
    # attribute access throws AttributeError on those instead of just
    # treating it as "not disabled"
    if contact_settings.get("is_disabled"):
        return {"sent": False}

    email = validate_email_address(sender, throw=True)
    body = escape_html(message)
    display_name = (name or "").strip() or email.split("@")[0]

    phone = (phone or "").strip()
    if phone and not re.fullmatch(r"\d{10}", phone):
        frappe.throw(_("Mobile number must be exactly 10 digits"))

    doc = frappe.get_doc(
        {
            "doctype": "Contact Query",
            "sender_email": email,
            "sender_name": (name or "").strip() or None,
            "sender_phone": phone or None,
            "query_type": (query_type or "").strip() or None,
            "subject": subject,
            "message": body,
            "status": "Open",
        }
    )
    doc.insert(ignore_permissions=True)
    _create_lead_for_contact_query(doc, phone)

    with suppress(frappe.OutgoingEmailError):
        forward_to_email = frappe.db.get_single_value(
            "Contact Us Settings", "forward_to_email"
        )
        if forward_to_email:
            frappe.sendmail(
                recipients=forward_to_email,
                reply_to=email,
                content=f"<div style='white-space: pre-wrap'>{body}</div>",
                subject=subject,
                reference_doctype="Contact Query",
                reference_name=doc.name,
                now=True,
            )

        reply_template = (
            CONTACT_REPLY_TEMPLATE_NAME
            if frappe.db.exists("Email Template", CONTACT_REPLY_TEMPLATE_NAME)
            else None
        )
        if reply_template:
            from frappe.email.doctype.email_template.email_template import (
                get_email_template,
            )

            rendered = get_email_template(
                reply_template,
                {"name": display_name, "message": body, "subject": subject},
            )
            reply_subject = rendered.get("subject")
            reply_content = rendered.get("message")
        else:
            reply = _(
                "Thank you for reaching out to us. We will get back to "
                "you at the earliest.\n\nYour query:\n\n{0}"
            ).format(body)
            reply_subject = _("We've received your query!")
            reply_content = f"<div style='white-space: pre-wrap'>{reply}</div>"

        frappe.sendmail(
            recipients=email,
            subject=reply_subject,
            content=reply_content,
            reference_doctype="Contact Query",
            reference_name=doc.name,
            now=True,
        )
        _log_contact_reply(doc.name, email, reply_subject, reply_content)

    frappe.clear_last_message()
    frappe.db.commit()
    return {"sent": True}


@frappe.whitelist(allow_guest=True)
def get_social_logins(redirect_to="/"):
    """Enabled Social Login Keys with ready-to-use authorize URLs for
    the SPA login page (same providers Frappe's own login shows)."""
    from frappe.utils.oauth import get_oauth2_authorize_url

    providers = []
    for key in frappe.get_all(
        "Social Login Key",
        filters={"enable_social_login": 1},
        fields=["name", "provider_name", "icon"],
    ):
        try:
            providers.append(
                {
                    "name": key.name,
                    "provider_name": key.provider_name,
                    "icon": key.icon,
                    "auth_url": get_oauth2_authorize_url(
                        key.name, redirect_to
                    ),
                }
            )
        except Exception:
            # misconfigured provider — skip rather than break login
            continue
    return providers


def _require_login():
    if frappe.session.user == "Guest":
        frappe.throw(_("Please log in first"), frappe.PermissionError)


def _require_desk_access():
    """Gate for the Next.js Admin Panel — same check the navbar already
    uses to decide whether to show the Admin Panel / Desk links."""
    _require_login()
    if frappe.db.get_value("User", frappe.session.user, "user_type") != "System User":
        frappe.throw(_("Not permitted"), frappe.PermissionError)


# Admin Panel section -> roles that unlock it. System Manager gets
# everything; a Newsletter Manager sees only the Newsletter section, a
# Blogger only Blog, a Sales Manager the sales side, and so on.
ADMIN_SECTION_ROLES = {
    "sales": ("Sales Manager",),
    "stock": ("Sales Manager", "Stock Manager"),
    "newsletter": ("Newsletter Manager",),
    "blog": ("Blogger", "Website Manager"),
    "deals": ("Sales Manager",),
    "contact": ("Sales Manager", "Newsletter Manager"),
    # site-wide settings — System Manager only, no other role unlocks it
    "settings": (),
}


def _admin_sections():
    """Sections of the admin panel the session user may open."""
    roles = set(frappe.get_roles())
    if "System Manager" in roles or "Administrator" == frappe.session.user:
        return list(ADMIN_SECTION_ROLES)
    return [
        section
        for section, allowed in ADMIN_SECTION_ROLES.items()
        if roles & set(allowed)
    ]


def _require_admin(section):
    """Desk access + the role that unlocks this admin section."""
    _require_desk_access()
    if section not in _admin_sections():
        frappe.throw(_("Not permitted"), frappe.PermissionError)


HOMEPAGE_DESIGNS = (
    "classic",
    "bookstore",
    "ecommerce",
    "portal",
    "personal",
    "erpnext",
    "custom",
)


@frappe.whitelist()
def set_homepage_design(design):
    """Switch the homepage design (the 'Use this' button on /demos
    pages). Needs write access to Website Settings."""
    _require_login()
    if not frappe.has_permission("Website Settings", "write"):
        frappe.throw(_("Not permitted"), frappe.PermissionError)
    if design not in HOMEPAGE_DESIGNS:
        frappe.throw(_("Unknown homepage design: {0}").format(design))
    frappe.db.set_single_value("Website Settings", "homepage_design", design)
    frappe.db.commit()
    frappe.clear_cache()
    return {"homepage_design": design}


@frappe.whitelist()
def get_session_user():
    """Profile of the logged-in user for the navbar avatar and
    the My Account page."""
    _require_login()
    user = frappe.get_doc("User", frappe.session.user)
    return {
        "user": user.name,
        "email": user.email,
        "first_name": user.first_name,
        "last_name": user.last_name,
        "full_name": user.full_name,
        "user_image": user.user_image,
        "username": user.username,
        "mobile_no": user.mobile_no,
        "phone": user.phone,
        # "System User" == desk access (shows the Desk link)
        "desk_access": user.user_type == "System User",
        # admin panel sections this user's roles unlock
        "admin_sections": _admin_sections()
        if user.user_type == "System User"
        else [],
    }


# lowercase letters/digits, then dots/underscores allowed, 3-30 chars
USERNAME_RE = re.compile(r"^[a-z0-9][a-z0-9._]{2,29}$")


def _normalize_username(username):
    return (username or "").strip().lower()


def _username_taken(username, exclude_user=None):
    owner = frappe.db.get_value("User", {"username": username}, "name")
    return bool(owner and owner != exclude_user)


@frappe.whitelist()
def check_username_availability(username):
    """Live availability check while the user types a new username."""
    _require_login()
    username = _normalize_username(username)
    valid = bool(USERNAME_RE.match(username))
    return {
        "username": username,
        "valid": valid,
        "available": valid
        and not _username_taken(username, frappe.session.user),
    }


def _unique_username_for(email):
    """Auto-assign a username from the email prefix at sign-up,
    suffixing a number until it's free (ram, ram1, ram2, ...)."""
    base = re.sub(r"[^a-z0-9]", "", (email.split("@")[0] or "").lower())[:24]
    if not base or not USERNAME_RE.match(base):
        base = f"user{random_string(6).lower()}"
    candidate, counter = base, 0
    while _username_taken(candidate):
        counter += 1
        candidate = f"{base}{counter}"
    return candidate


@frappe.whitelist()
def update_my_profile(
    first_name=None,
    last_name=None,
    mobile_no=None,
    phone=None,
    username=None,
):
    """Let the logged-in user edit their own basic profile fields."""
    _require_login()
    user = frappe.get_doc("User", frappe.session.user)
    for field, value in {
        "first_name": first_name,
        "last_name": last_name,
        "mobile_no": mobile_no,
        "phone": phone,
    }.items():
        if value is not None:
            user.set(field, value)

    if username is not None:
        username = _normalize_username(username)
        if username != (user.username or ""):
            if not USERNAME_RE.match(username):
                frappe.throw(
                    _(
                        "Username must be 3-30 characters — lowercase "
                        "letters, numbers, dots or underscores."
                    )
                )
            if _username_taken(username, user.name):
                frappe.throw(
                    _("Username {0} is already taken").format(username)
                )
            user.username = username

    user.flags.ignore_permissions = True
    user.save()
    frappe.db.commit()
    return get_session_user()


PROFILE_IMAGE_EXTENSIONS = {"jpg", "jpeg", "png", "webp", "gif"}
PROFILE_IMAGE_MAX_BYTES = 2 * 1024 * 1024


@frappe.whitelist()
def update_my_profile_image(filename, content):
    """Set the logged-in user's avatar. `content` is base64 (no data:
    prefix) — sent by the SPA so portal users don't need write access
    to the File doctype's attach flow."""
    import base64

    _require_login()
    ext = (filename or "").rsplit(".", 1)[-1].lower()
    if ext not in PROFILE_IMAGE_EXTENSIONS:
        frappe.throw(_("Please choose a JPG, PNG, WEBP or GIF image"))
    try:
        raw = base64.b64decode(content or "", validate=True)
    except Exception:
        frappe.throw(_("Could not read the image, please try again"))
    if not raw:
        frappe.throw(_("Could not read the image, please try again"))
    if len(raw) > PROFILE_IMAGE_MAX_BYTES:
        frappe.throw(_("Image must be smaller than 2 MB"))

    from frappe.utils.file_manager import save_file

    file_doc = save_file(
        f"avatar-{frappe.generate_hash(length=8)}.{ext}",
        raw,
        "User",
        frappe.session.user,
        is_private=0,
    )
    frappe.db.set_value(
        "User", frappe.session.user, "user_image", file_doc.file_url
    )
    frappe.db.commit()
    return get_session_user()


# Frappe's portal routes -> doctypes, for Portal Settings custom menu
# items that carry only a route (Desk's custom rows have no doctype)
PORTAL_ROUTE_DOCTYPES = {
    "orders": "Sales Order",
    "invoices": "Sales Invoice",
    "shipments": "Delivery Note",
    "issues": "Issue",
    "quotations": "Quotation",
    "addresses": "Address",
    "project": "Project",
    "projects": "Project",
    "timesheets": "Timesheet",
    "material-requests": "Material Request",
    "purchase-orders": "Purchase Order",
    "purchase-invoices": "Purchase Invoice",
    "supplier-quotations": "Supplier Quotation",
    "rfq": "Request for Quotation",
}

# portal routes that exist as branded SPA pages — menu links, not lists
PORTAL_SPA_ROUTES = {
    "newsletters": "/newsletters",
    "newsletter": "/newsletters",
    "blog": "/blog",
}


@frappe.whitelist()
def get_portal_sections():
    """My Account sections from Portal Settings: enabled menu items
    whose role the logged-in user has (no role = everyone). Honors
    Hide Standard Menu and the Custom Menu, like Frappe's own portal.

    Section kinds: {title, doctype} renders a document list,
    {title, route} links to a branded SPA page, {title, href} links to
    a server-rendered page outside the SPA."""
    _require_login()
    user_roles = set(frappe.get_roles())
    sections = []
    seen = set()
    try:
        portal = frappe.get_cached_doc("Portal Settings")
    except Exception:
        return sections

    items = []
    if not portal.get("hide_standard_menu"):
        items += list(portal.menu)
    items += list(portal.get("custom_menu") or [])

    for item in items:
        if not item.enabled:
            continue
        if item.role and item.role not in user_roles:
            continue

        route_key = (item.route or "").strip("/ ").lower()
        if route_key in PORTAL_SPA_ROUTES:
            spa_route = PORTAL_SPA_ROUTES[route_key]
            if spa_route in seen:
                continue
            seen.add(spa_route)
            sections.append({"title": item.title, "route": spa_route})
            continue

        doctype = item.reference_doctype or PORTAL_ROUTE_DOCTYPES.get(
            route_key
        )
        if doctype and frappe.db.exists("DocType", doctype):
            if doctype in seen:
                continue
            seen.add(doctype)
            sections.append({"title": item.title, "doctype": doctype})
        elif item.route:
            if item.route in seen:
                continue
            seen.add(item.route)
            sections.append({"title": item.title, "href": item.route})
    return sections


def _party_filters(meta, user):
    """Restrict a portal list to the logged-in user: linked
    customer/supplier when ERPNext linkage exists, else own docs."""
    try:
        from erpnext.controllers.website_list_for_contact import (
            get_customers_suppliers,
        )

        customers, suppliers = get_customers_suppliers(meta.name, user)
        if customers and meta.has_field("customer"):
            return {"customer": ["in", customers]}
        if suppliers and meta.has_field("supplier"):
            return {"supplier": ["in", suppliers]}
    except Exception:
        pass
    if meta.has_field("raised_by"):
        return {"raised_by": user}
    return {"owner": user}


@frappe.whitelist()
def get_portal_list(doctype, limit=20):
    """Rows for one My Account section (doctype must be granted by
    Portal Settings for this user)."""
    _require_login()
    allowed = {s.get("doctype") for s in get_portal_sections()}
    if doctype not in allowed:
        frappe.throw(_("Not permitted"), frappe.PermissionError)

    user = frappe.session.user
    meta = frappe.get_meta(doctype)
    filters = _party_filters(meta, user)
    if meta.is_submittable:
        filters["docstatus"] = ["<", 2]

    date_field = next(
        (
            f
            for f in ("transaction_date", "posting_date", "date")
            if meta.has_field(f)
        ),
        None,
    )
    subject_field = next(
        (
            f
            for f in ("subject", "title", "project_name", "item_name")
            if meta.has_field(f)
        ),
        None,
    )
    has_status = bool(meta.has_field("status"))
    has_total = bool(meta.has_field("grand_total"))

    fields = ["name", "creation"]
    if date_field:
        fields.append(date_field)
    if subject_field:
        fields.append(subject_field)
    if has_status:
        fields.append("status")
    if has_total:
        fields.append("grand_total")
        if meta.has_field("currency"):
            fields.append("currency")

    rows = frappe.get_all(
        doctype,
        filters=filters,
        fields=fields,
        order_by="creation desc",
        limit=min(int(limit), 50),
    )
    return {
        "has_status": has_status,
        "has_total": has_total,
        "has_subject": bool(subject_field),
        "rows": [
            {
                "name": row.name,
                "date": str(row.get(date_field) or row.creation)[:10],
                "subject": row.get(subject_field),
                "status": row.get("status"),
                "total": row.get("grand_total"),
                "currency": row.get("currency"),
            }
            for row in rows
        ],
    }


@frappe.whitelist()
def get_order_detail(name):
    """Full detail for one of the logged-in customer's own Sales Orders
    — items, address, taxes and payment/invoice status for the My
    Account order page. Ownership check mirrors get_portal_list's, so a
    customer can't view another customer's order by guessing its name."""
    _require_login()
    if not frappe.db.exists("Sales Order", name):
        frappe.throw(_("Order not found"), frappe.DoesNotExistError)
    so = frappe.get_doc("Sales Order", name)

    from erpnext.controllers.website_list_for_contact import (
        get_customers_suppliers,
    )

    customers, _suppliers = get_customers_suppliers(
        "Sales Order", frappe.session.user
    )
    if so.customer not in (customers or []):
        frappe.throw(_("Not permitted"), frappe.PermissionError)

    return _build_order_detail(so)


def _build_order_detail(so):
    """Shared shape behind get_order_detail (customer, ownership-checked)
    and admin_get_order_detail (staff, desk-access-checked)."""
    from frappe.utils import fmt_money

    currency = so.currency
    sales_invoice = frappe.db.get_value(
        "Sales Invoice Item",
        {"sales_order": so.name, "docstatus": 1},
        "parent",
    )

    # delivery + shipment tracking — Sales Order has no direct link to
    # either, so trace Sales Order -> Delivery Note -> Shipment
    delivery_notes = []
    shipments = []
    try:
        dn_names = frappe.get_all(
            "Delivery Note Item",
            filters={"against_sales_order": so.name, "docstatus": 1},
            pluck="parent",
            distinct=True,
        )
        if dn_names:
            delivery_notes = frappe.get_all(
                "Delivery Note",
                filters={"name": ["in", dn_names]},
                fields=["name", "posting_date", "status", "per_billed"],
                order_by="posting_date desc",
            )
            shipment_names = frappe.get_all(
                "Shipment Delivery Note",
                filters={"delivery_note": ["in", dn_names]},
                pluck="parent",
                distinct=True,
            )
            if shipment_names:
                shipments = frappe.get_all(
                    "Shipment",
                    filters={"name": ["in", shipment_names]},
                    fields=[
                        "name",
                        "status",
                        "service_provider",
                        "carrier",
                        "carrier_service",
                        "awb_number",
                        "tracking_url",
                        "tracking_status",
                        "tracking_status_info",
                    ],
                )
    except Exception:
        frappe.log_error(
            frappe.get_traceback(),
            f"webstore: delivery/shipment lookup failed for {so.name}",
        )

    return {
        "name": so.name,
        "status": so.status,
        "docstatus": so.docstatus,
        "transaction_date": str(so.transaction_date),
        "delivery_date": str(so.delivery_date) if so.delivery_date else None,
        "currency": currency,
        "customer_name": so.customer_name,
        "contact_email": so.contact_email,
        "contact_mobile": so.contact_mobile,
        "address_display": so.address_display,
        "shipping_address": so.shipping_address,
        "webstore_payment_method": so.webstore_payment_method,
        "webstore_payment_status": so.webstore_payment_status,
        "webstore_payment_reference": so.webstore_payment_reference,
        "webstore_payment_proof": so.webstore_payment_proof,
        "items": [
            {
                "item_code": it.item_code,
                "item_name": it.item_name,
                "image": it.image,
                "qty": it.qty,
                "rate": it.rate,
                "amount": it.amount,
                "formatted_rate": fmt_money(it.rate, currency=currency),
                "formatted_amount": fmt_money(it.amount, currency=currency),
            }
            for it in so.items
        ],
        "taxes": [
            {
                "description": t.description,
                "amount": t.tax_amount,
                "formatted": fmt_money(t.tax_amount, currency=currency),
            }
            for t in so.taxes
        ],
        "net_total": so.net_total,
        "formatted_net_total": fmt_money(so.net_total, currency=currency),
        "grand_total": so.grand_total,
        "formatted_grand_total": fmt_money(so.grand_total, currency=currency),
        "sales_invoice": sales_invoice,
        "delivery_notes": [
            {
                "name": dn.name,
                "posting_date": str(dn.posting_date) if dn.posting_date else None,
                "status": dn.status,
                "per_billed": dn.per_billed,
            }
            for dn in delivery_notes
        ],
        "shipments": [dict(s) for s in shipments],
    }


@frappe.whitelist()
def raise_issue(subject, description=None):
    """Create a support Issue raised by the logged-in user."""
    _require_login()
    if not frappe.db.exists("DocType", "Issue"):
        frappe.throw(_("Support issues are not enabled on this site"))
    doc = frappe.get_doc(
        {
            "doctype": "Issue",
            "subject": escape_html(subject),
            "description": description,
            "raised_by": frappe.session.user,
        }
    )
    doc.flags.ignore_permissions = True
    doc.insert()
    frappe.db.commit()
    return {"name": doc.name}


# ------------------------------------------------------------------
# Shop — data for the Next.js storefront (homepage + /shop). The SPA
# renders these itself instead of the webshop's server-side pages.
# ------------------------------------------------------------------


def _webstore(field, fallback=None):
    """Read a storefront setting from AdiWebstore Settings, falling
    back to the given value when unset."""
    try:
        value = frappe.db.get_single_value("AdiWebstore Settings", field)
    except Exception:
        value = None
    return value if value not in (None, "", 0) else fallback


def _webstore_flag(field, default):
    """Checkbox/number setting where 0 is a real value (not 'unset')."""
    try:
        value = frappe.db.get_single_value("AdiWebstore Settings", field)
    except Exception:
        value = None
    return int(value) if value is not None else default


def _shop_price_list():
    try:
        webshop = frappe.db.get_single_value("Webshop Settings", "price_list")
    except Exception:
        webshop = None
    return _webstore("price_list", webshop or "Standard Selling")


def _shop_prices():
    """item_code -> {rate, currency, formatted} from the shop price list."""
    from frappe.utils import fmt_money

    rows = frappe.get_all(
        "Item Price",
        filters={"price_list": _shop_price_list(), "selling": 1},
        fields=["item_code", "price_list_rate", "currency"],
    )
    return {
        r.item_code: {
            "rate": r.price_list_rate,
            "currency": r.currency or "INR",
            "formatted": fmt_money(
                r.price_list_rate, currency=r.currency or "INR"
            ),
        }
        for r in rows
    }


def _group_product_counts():
    """Item Group name -> count of published website items, where a
    parent group's count includes all of its descendants."""
    per_group = dict(
        frappe.db.sql(
            """
            select i.item_group, count(*)
            from `tabWebsite Item` wi
            join `tabItem` i on i.name = wi.item_code
            where wi.published = 1
            group by i.item_group
            """
        )
    )
    ranges = {
        g.name: (g.lft, g.rgt)
        for g in frappe.get_all("Item Group", fields=["name", "lft", "rgt"])
    }
    counts = {}
    for name, (lft, rgt) in ranges.items():
        counts[name] = sum(
            qty
            for group, qty in per_group.items()
            if group in ranges
            and ranges[group][0] >= lft
            and ranges[group][1] <= rgt
        )
    return counts


def _website_groups():
    counts = _group_product_counts()
    groups = frappe.get_all(
        "Item Group",
        filters={"show_in_website": 1},
        fields=[
            "name",
            "item_group_name",
            "group_name_hi",
            "image",
            "route",
            "website_title",
        ],
        order_by="weightage desc, lft asc",
    )
    return [
        {
            "name": g.name,
            "label": g.website_title or g.item_group_name or g.name,
            # Hindi mode label — falls back to the main label when blank
            "label_hi": g.group_name_hi
            or g.website_title
            or g.item_group_name
            or g.name,
            "image": g.image,
            "route": g.route,
            "count": counts.get(g.name, 0),
        }
        for g in groups
        if counts.get(g.name, 0)
    ]


def _should_show_price():
    """Webshop Settings -> Display Settings: show_price, and
    hide_price_for_guest for anonymous visitors specifically."""
    wss = frappe.get_cached_doc("Webshop Settings")
    if not wss.get("show_price"):
        return False
    if wss.get("hide_price_for_guest") and frappe.session.user == "Guest":
        return False
    return True


def _stock_qty_map(item_codes):
    """item_code -> total actual_qty across all warehouses, for the
    Webshop Settings "Show Stock Availability/Quantity" toggles."""
    codes = [c for c in dict.fromkeys(item_codes) if c]
    if not codes:
        return {}
    rows = frappe.db.sql(
        """
        select item_code, sum(actual_qty)
        from `tabBin`
        where item_code in %(codes)s
        group by item_code
        """,
        {"codes": codes},
    )
    return dict(rows)


def _product_rows(rows, prices):
    # Hindi names live on Item / Item Group — one lookup per batch
    codes = [x.item_code for x in rows if x.item_code]
    hi_names = (
        dict(
            frappe.get_all(
                "Item",
                filters={"name": ["in", codes]},
                fields=["name", "item_name_hi"],
                as_list=True,
            )
        )
        if codes
        else {}
    )
    group_names = list({x.item_group for x in rows if x.item_group})
    hi_groups = (
        dict(
            frappe.get_all(
                "Item Group",
                filters={"name": ["in", group_names]},
                fields=["name", "group_name_hi"],
                as_list=True,
            )
        )
        if group_names
        else {}
    )

    show_price = _should_show_price()
    stock = _stock_qty_map(codes)

    out = []
    for x in rows:
        price = prices.get(x.item_code)
        title = x.web_item_name or x.item_name or x.item_code
        qty = stock.get(x.item_code) or 0
        out.append(
            {
                "name": x.name,
                "title": title,
                "title_hi": hi_names.get(x.item_code) or title,
                "item_code": x.item_code,
                "route": x.route,
                "image": x.website_image or x.thumbnail,
                "item_group": x.item_group,
                "item_group_hi": hi_groups.get(x.item_group) or x.item_group,
                "short_description": x.short_description,
                "price": price if show_price else None,
                "stock_qty": qty,
                "in_stock": qty > 0,
            }
        )
    return out


_WEBSITE_ITEM_FIELDS = [
    "name",
    "web_item_name",
    "item_name",
    "item_code",
    "route",
    "website_image",
    "thumbnail",
    "item_group",
    "short_description",
    "ranking",
    "creation",
]


@frappe.whitelist(allow_guest=True)
def validate_coupon_code(code):
    """Look up + validate a coupon for the cart summary preview.

    Only checks validity window / usage limit and returns the linked
    Pricing Rule's discount for display — the authoritative discount
    is computed by ERPNext's own pricing rule engine when the order is
    placed with this same code set as coupon_code (see place_order)."""
    from frappe.utils import getdate, nowdate

    code = (code or "").strip()
    if not code:
        frappe.throw(_("Enter a coupon code"))
    if not frappe.db.exists("Coupon Code", {"coupon_code": code}):
        frappe.throw(_("Invalid coupon code"))

    coupon = frappe.get_doc("Coupon Code", {"coupon_code": code})
    today = getdate(nowdate())
    if coupon.valid_from and getdate(coupon.valid_from) > today:
        frappe.throw(_("This coupon isn't active yet"))
    if coupon.valid_upto and getdate(coupon.valid_upto) < today:
        frappe.throw(_("This coupon has expired"))
    if coupon.maximum_use and (coupon.used or 0) >= coupon.maximum_use:
        frappe.throw(_("This coupon has reached its usage limit"))

    discount_percentage = None
    discount_amount = None
    if coupon.pricing_rule:
        pr = frappe.db.get_value(
            "Pricing Rule",
            coupon.pricing_rule,
            ["discount_percentage", "discount_amount"],
            as_dict=True,
        )
        if pr:
            discount_percentage = pr.discount_percentage or None
            discount_amount = pr.discount_amount or None

    return {
        "coupon_code": coupon.coupon_code,
        "discount_percentage": discount_percentage,
        "discount_amount": discount_amount,
    }


@frappe.whitelist()
def get_my_wishlist():
    """The logged-in user's wishlist, re-resolved against live Website
    Item data (price/stock/etc.) rather than the Wishlist Item rows'
    point-in-time snapshot — add/remove stay on webshop's own
    add_to_wishlist/remove_from_wishlist, this just lists it richly."""
    if not frappe.db.exists("Wishlist", frappe.session.user):
        return {"items": []}
    codes = frappe.get_all(
        "Wishlist Item",
        filters={"parent": frappe.session.user},
        pluck="item_code",
    )
    if not codes:
        return {"items": []}
    rows = frappe.get_all(
        "Website Item",
        filters={"item_code": ("in", codes), "published": 1},
        fields=_WEBSITE_ITEM_FIELDS,
    )
    return {"items": _product_rows(rows, _shop_prices())}


@frappe.whitelist(allow_guest=True)
def get_shop_home():
    """Everything the bookstore homepage needs in one call:
    ad slideshow, website item groups and the newest products."""
    slides = []
    slideshow = _webstore(
        "homepage_slideshow",
        # legacy location: Adi Settings custom field on Website Settings
        frappe.get_cached_doc("Website Settings").get("homepage_slideshow"),
    )
    if slideshow and frappe.db.exists("Website Slideshow", slideshow):
        ss = frappe.get_cached_doc("Website Slideshow", slideshow)
        slides = [
            {
                "image": s.image,
                "heading": s.heading,
                "description": s.description,
            }
            for s in (ss.slideshow_items or [])
            if s.image
        ]

    new_arrivals_limit = int(_webstore("homepage_new_arrivals_limit", 8))
    rows = frappe.get_all(
        "Website Item",
        filters={"published": 1},
        fields=_WEBSITE_ITEM_FIELDS,
        order_by="ranking desc, creation desc",
        limit_page_length=new_arrivals_limit,
    )
    return {
        "slides": slides,
        "slideshow_style": _webstore("slideshow_style", "Showcase"),
        # Photo-hero config (defaults ship with the app)
        "hero": {
            "photo": _webstore(
                "hero_photo",
                "/assets/gitabook_next/gbs/images/hero-photo.jpg",
            ),
            "title": _webstore("hero_title"),
            "tagline": _webstore("hero_tagline"),
            "primary_label": _webstore("hero_primary_label"),
            "primary_url": _webstore("hero_primary_url", "/shop"),
            "secondary_label": _webstore("hero_secondary_label"),
            "secondary_url": _webstore("hero_secondary_url", "/shop"),
            "full_width": _webstore_flag("hero_full_width", 0),
            "keep_aspect": _webstore_flag("hero_keep_aspect", 0),
        },
        "groups": _website_groups(),
        "products": _product_rows(rows, _shop_prices()),
        # lets the frontend know whether "Load more" has anything left
        "products_total": frappe.db.count("Website Item", {"published": 1}),
        "category_limit": int(_webstore("homepage_category_limit", 8)),
        "new_arrivals_limit": new_arrivals_limit,
    }


@frappe.whitelist(allow_guest=True)
def get_shop_products(
    group=None,
    search=None,
    start=0,
    page_length=24,
    sort="new",
    min_price=None,
    max_price=None,
):
    """Published website items for the /shop page — filtered by item
    group (including its sub-groups), price range, searched, sorted
    and paged."""
    rows = frappe.get_all(
        "Website Item",
        filters={"published": 1},
        fields=_WEBSITE_ITEM_FIELDS,
        order_by="creation desc",
        limit_page_length=0,
    )

    if group and frappe.db.exists("Item Group", group):
        lft, rgt = frappe.db.get_value("Item Group", group, ["lft", "rgt"])
        allowed = {
            g.name
            for g in frappe.get_all(
                "Item Group",
                filters={"lft": [">=", lft], "rgt": ["<=", rgt]},
                fields=["name"],
            )
        }
        rows = [x for x in rows if x.item_group in allowed]

    products = _product_rows(rows, _shop_prices())

    if search:
        q = str(search).strip().lower()
        products = [
            p
            for p in products
            if q in (p["title"] or "").lower()
            or q in (p["title_hi"] or "").lower()
            or q in (p["item_code"] or "").lower()
            or q in (p["item_group"] or "").lower()
            or q in (p["item_group_hi"] or "").lower()
        ]

    def rate(p):
        return p["price"]["rate"] if p["price"] else None

    if min_price not in (None, ""):
        products = [
            p for p in products if rate(p) is not None
            and rate(p) >= float(min_price)
        ]
    if max_price not in (None, ""):
        products = [
            p for p in products if rate(p) is not None
            and rate(p) <= float(max_price)
        ]

    if sort == "name":
        products.sort(key=lambda p: p["title"])
    elif sort == "price_asc":
        products.sort(key=lambda p: (rate(p) is None, rate(p) or 0))
    elif sort == "price_desc":
        products.sort(
            key=lambda p: (rate(p) is None, -(rate(p) or 0))
        )
    # "new" keeps the creation desc order from the query

    start = int(start or 0)
    default_page = int(_webstore("products_per_page", 24))
    # cap high enough that "Load more" can reveal the whole catalog
    page_length = min(int(page_length or default_page), 500)
    return {
        "items": products[start : start + page_length],
        "total": len(products),
        "groups": _website_groups(),
    }


@frappe.whitelist(allow_guest=True)
def get_shop_product(name):
    """Full detail of one published website item for the product
    dialog: long description, price, image and unit."""
    wi = frappe.get_doc("Website Item", name)
    if not wi.published:
        frappe.throw(_("Not found"), frappe.DoesNotExistError)
    item = frappe.db.get_value(
        "Item",
        wi.item_code,
        ["description", "stock_uom", "image", "item_name_hi"],
        as_dict=True,
    ) or frappe._dict()
    price = _shop_prices().get(wi.item_code)

    # every image of the product: website image, its slideshow, item image
    images = []

    def push(url):
        if url and url not in images:
            images.append(url)

    push(wi.website_image)
    if wi.get("slideshow"):
        for slide in frappe.get_all(
            "Website Slideshow Item",
            filters={"parent": wi.slideshow},
            fields=["image"],
            order_by="idx",
        ):
            push(slide.image)
    push(item.image)

    wss = frappe.get_cached_doc("Webshop Settings")
    qty = _stock_qty_map([wi.item_code]).get(wi.item_code) or 0

    attachments = []
    if wss.get("show_attachments"):
        attachments = frappe.get_all(
            "File",
            filters={
                "attached_to_doctype": "Item",
                "attached_to_name": wi.item_code,
                "is_private": 0,
            },
            fields=["file_name", "file_url"],
        )

    title = wi.web_item_name or wi.item_name or wi.item_code
    return {
        "name": wi.name,
        "title": title,
        "title_hi": item.item_name_hi or title,
        "item_code": wi.item_code,
        "item_group": wi.item_group,
        "item_group_hi": frappe.db.get_value(
            "Item Group", wi.item_group, "group_name_hi"
        )
        or wi.item_group,
        "image": wi.website_image or wi.get("thumbnail"),
        "images": images,
        "description": wi.get("web_long_description")
        or wi.get("short_description")
        or item.description,
        "uom": item.stock_uom,
        "price": price if _should_show_price() else None,
        "stock_qty": qty,
        "in_stock": qty > 0,
        "attachments": attachments,
    }


def _social_links():
    """Footer social icons from AdiWebstore Settings → Footer."""
    try:
        settings = frappe.get_cached_doc("AdiWebstore Settings")
    except Exception:
        return []
    return [
        {"platform": row.platform, "url": row.url, "custom_icon": row.get("custom_icon")}
        for row in settings.get("social_links") or []
        if row.url
    ]


def _payment_methods(subtotal=None):
    """Enabled payment modes from AdiWebstore Settings → Payments.

    Cash on Delivery drops out of the list once the cart total is over
    the configured COD max amount (both here, so checkout never offers
    it, and again in place_order, so it can't be forced server-side)."""
    from frappe.utils import flt

    try:
        settings = frappe.get_cached_doc("AdiWebstore Settings")
    except Exception:
        return []
    cod_max = flt(settings.get("cod_max_amount"))
    rows = []
    for row in settings.get("payment_methods") or []:
        if not row.enabled:
            continue
        is_cod = row.payment_type == "Cash on Delivery"
        if is_cod and cod_max and subtotal is not None and flt(subtotal) > cod_max:
            continue
        cod_charge = None
        if is_cod and subtotal is not None:
            tier = _cod_charge(subtotal)
            if tier:
                from frappe.utils import fmt_money

                cod_charge = {
                    "amount": flt(tier.charge_amount),
                    "formatted": fmt_money(tier.charge_amount, currency="INR"),
                    "name": tier.charge_name,
                }
        rows.append(
            {
                "id": row.name,
                "title": row.title,
                "payment_type": row.payment_type,
                "offer_tag": row.offer_tag,
                "icon": row.icon,
                "qr_image": row.qr_image,
                "upi_id": row.upi_id,
                "instructions": row.instructions,
                "cod_charge": cod_charge,
            }
        )
    return rows


def _cod_charge(subtotal):
    """Tiered COD fee for this cart total — the smallest-cap row the
    total still fits under — or None if no tier applies."""
    from frappe.utils import flt

    try:
        settings = frappe.get_cached_doc("AdiWebstore Settings")
    except Exception:
        return None
    tiers = sorted(
        (settings.get("cod_charges") or []), key=lambda r: flt(r.max_amount)
    )
    for row in tiers:
        if flt(subtotal) <= flt(row.max_amount):
            return row
    return None


def _cart_weight(order_items):
    """Total net weight of the cart from Item.weight_per_unit."""
    from frappe.utils import flt

    codes = [row["item_code"] for row in order_items]
    weights = dict(
        frappe.get_all(
            "Item",
            filters={"name": ["in", codes]},
            fields=["name", "weight_per_unit"],
            as_list=True,
        )
    )
    return sum(
        flt(weights.get(row["item_code"])) * flt(row["qty"])
        for row in order_items
    )


def _shipping_estimate(order_items, subtotal):
    """Preview the AdiWebstore shipping rule for a cart. Mirrors
    ERPNext's Shipping Rule logic (Fixed / Net Total / Net Weight)."""
    from frappe.utils import flt, fmt_money

    rule_name = _webstore("shipping_rule")
    if not rule_name or not frappe.db.exists("Shipping Rule", rule_name):
        return None
    rule = frappe.get_cached_doc("Shipping Rule", rule_name)
    if rule.disabled:
        return None

    if rule.calculate_based_on == "Fixed":
        amount = flt(rule.shipping_amount)
        value = None
    else:
        value = (
            flt(subtotal)
            if rule.calculate_based_on == "Net Total"
            else _cart_weight(order_items)
        )
        amount = 0
        for condition in rule.conditions or []:
            beyond = not flt(condition.to_value)
            if flt(condition.from_value) <= value and (
                beyond or value <= flt(condition.to_value)
            ):
                amount = flt(condition.shipping_amount)
                break

    return {
        "rule": rule.name,
        "label": rule.label or rule.name,
        "based_on": rule.calculate_based_on,
        "value": value,
        "amount": amount,
        "formatted": fmt_money(amount, currency="INR"),
    }


@frappe.whitelist(allow_guest=True)
def get_checkout_info(items=None):
    """Everything the checkout page needs: enabled payment methods and
    a shipping estimate for the current cart."""
    import json as _json

    if isinstance(items, str):
        items = _json.loads(items or "[]")

    shipping = None
    subtotal = None
    if items:
        from frappe.utils import flt

        prices = _shop_prices()
        order_items = [
            {
                "item_code": row.get("item_code"),
                "qty": min(max(flt(row.get("qty") or 1), 1), 99),
            }
            for row in items
            if row.get("item_code")
        ]
        subtotal = sum(
            (prices.get(row["item_code"]) or {}).get("rate", 0) * row["qty"]
            for row in order_items
        )
        shipping = _shipping_estimate(order_items, subtotal)

    return {
        "payment_methods": _payment_methods(subtotal),
        "shipping": shipping,
        "checkout_note": _webstore("checkout_note"),
    }


def _customer_by_email(email):
    """Existing customer linked to a contact with this email, or None."""
    contact = frappe.db.get_value(
        "Contact Email", {"email_id": email}, "parent"
    )
    if not contact:
        return None
    return frappe.db.get_value(
        "Dynamic Link",
        {
            "parenttype": "Contact",
            "parent": contact,
            "link_doctype": "Customer",
        },
        "link_name",
    )


def _ensure_portal_user(customer_name):
    """Link the logged-in website user to the Customer's Portal Users
    so they see their orders on the portal."""
    user = frappe.session.user
    if not user or user == "Guest":
        return
    if frappe.db.get_value("User", user, "user_type") != "Website User":
        return
    # shop customers get the Customer role → portal orders/invoices work
    try:
        user_doc = frappe.get_doc("User", user)
        if "Customer" not in [r.role for r in user_doc.roles]:
            user_doc.flags.ignore_permissions = True
            user_doc.add_roles("Customer")
    except Exception:
        pass

    if frappe.db.exists(
        "Portal User",
        {"parenttype": "Customer", "parent": customer_name, "user": user},
    ):
        return
    doc = frappe.get_doc("Customer", customer_name)
    doc.append("portal_users", {"user": user})
    doc.flags.ignore_permissions = True
    doc.flags.ignore_mandatory = True
    doc.save(ignore_permissions=True)


def _find_or_create_customer(full_name, email, phone):
    """Match an existing customer by contact email, else create one
    (Individual) with a primary Contact, and link the logged-in
    website user as a portal user."""
    customer = _customer_by_email(email)
    if customer:
        _ensure_portal_user(customer)
        return customer

    group = _webstore(
        "default_customer_group",
        frappe.db.get_single_value("Webshop Settings", "default_customer_group")
        or "Individual",
    )
    customer = frappe.get_doc(
        {
            "doctype": "Customer",
            "customer_name": full_name,
            "customer_type": "Individual",
            "customer_group": group,
            "territory": frappe.db.get_single_value(
                "Selling Settings", "territory"
            )
            or "All Territories",
        }
    )
    customer.flags.ignore_permissions = True
    customer.flags.ignore_mandatory = True
    customer.insert(ignore_permissions=True)

    contact_doc = frappe.get_doc(
        {
            "doctype": "Contact",
            "first_name": full_name,
            "is_primary_contact": 1,
            "links": [
                {"link_doctype": "Customer", "link_name": customer.name}
            ],
        }
    )
    contact_doc.add_email(email, is_primary=True)
    if phone:
        contact_doc.add_phone(phone, is_primary_mobile_no=True)
    contact_doc.flags.ignore_permissions = True
    contact_doc.insert(ignore_permissions=True)

    # primary contact (+ the email/mobile Customer fetches from it)
    frappe.db.set_value(
        "Customer",
        customer.name,
        {
            "customer_primary_contact": contact_doc.name,
            "email_id": email,
            "mobile_no": phone,
        },
        update_modified=False,
    )
    _ensure_portal_user(customer.name)
    return customer.name


@frappe.whitelist()
def sync_cart(items):
    """Mirror the logged-in user's website cart onto their Customer
    (My Cart tab) so the shop can see who has what in the cart and for
    how long. Creates the Customer on first sync if needed.

    items: [{"item_code": ..., "qty": ...}] — the full current cart.
    """
    import json as _json

    from frappe.utils import date_diff, flt, now_datetime, nowdate

    _require_login()
    if isinstance(items, str):
        items = _json.loads(items or "[]")
    if not isinstance(items, list) or len(items) > 50:
        frappe.throw(_("Invalid cart"))

    user = frappe.get_doc("User", frappe.session.user)
    customer_name = _find_or_create_customer(
        user.full_name or user.first_name or user.name,
        user.email or user.name,
        user.mobile_no,
    )
    customer = frappe.get_doc("Customer", customer_name)

    prices = _shop_prices()
    now = now_datetime()
    existing = {
        row.item_code: row for row in customer.get("webstore_cart") or []
    }

    rows = []
    total = 0.0
    for entry in items:
        code = entry.get("item_code")
        if not code or not frappe.db.exists(
            "Website Item", {"item_code": code, "published": 1}
        ):
            continue
        qty = int(min(max(flt(entry.get("qty") or 1), 1), 99))
        prev = existing.get(code)
        added_on = prev.added_on if prev else now
        rate = (prices.get(code) or {}).get(
            "rate", prev.rate if prev else 0
        )
        amount = flt(rate) * qty
        total += amount
        rows.append(
            {
                "item_code": code,
                "item_title": frappe.db.get_value(
                    "Website Item", {"item_code": code}, "web_item_name"
                )
                or code,
                "qty": qty,
                "rate": rate,
                "amount": amount,
                "added_on": added_on,
                "last_updated": now if (not prev or prev.qty != qty) else prev.last_updated,
                "days_in_cart": date_diff(nowdate(), added_on),
            }
        )

    customer.set("webstore_cart", rows)
    customer.cart_last_updated = now
    customer.cart_total = total
    customer.flags.ignore_permissions = True
    customer.flags.ignore_mandatory = True
    customer.save(ignore_permissions=True)
    frappe.db.commit()
    return {"customer": customer_name, "items": len(rows), "total": total}


@frappe.whitelist()
def get_saved_cart():
    """The logged-in user's saved cart, shaped like local cart lines —
    used to restore the cart on a new device/browser after login."""
    _require_login()
    email = frappe.db.get_value("User", frappe.session.user, "email")
    customer = _customer_by_email(email or frappe.session.user)
    if not customer:
        return []
    rows = frappe.get_all(
        "AdiWebstore Cart Item",
        filters={"parenttype": "Customer", "parent": customer},
        fields=["item_code", "qty", "rate"],
        order_by="idx",
    )
    lines = []
    for row in rows:
        wi = frappe.db.get_value(
            "Website Item",
            {"item_code": row.item_code, "published": 1},
            ["name", "web_item_name", "website_image", "thumbnail"],
            as_dict=True,
        )
        if not wi:
            continue
        lines.append(
            {
                "item_code": row.item_code,
                "name": wi.name,
                "title": wi.web_item_name or row.item_code,
                "image": wi.website_image or wi.thumbnail,
                "rate": row.rate,
                "qty": row.qty,
            }
        )
    return lines


def _clear_saved_cart(customer_name):
    """Order placed — the saved cart on the Customer is done."""
    from frappe.utils import now_datetime

    frappe.db.delete(
        "AdiWebstore Cart Item",
        {"parenttype": "Customer", "parent": customer_name},
    )
    frappe.db.set_value(
        "Customer",
        customer_name,
        {"cart_total": 0, "cart_last_updated": now_datetime()},
        update_modified=False,
    )


def _customer_addresses(customer):
    """All address names linked to a customer."""
    return [
        row[0]
        for row in frappe.db.sql(
            """
            select dl.parent from `tabDynamic Link` dl
            join `tabAddress` a on a.name = dl.parent
            where dl.parenttype = 'Address'
                and dl.link_doctype = 'Customer' and dl.link_name = %s
                and a.disabled = 0
            order by a.is_primary_address desc, a.modified desc
            """,
            customer,
        )
    ]


@frappe.whitelist()
def get_my_addresses():
    """Saved addresses of the logged-in shopper — checkout address
    selection and the My Account → Addresses manager both use this."""
    _require_login()
    user = frappe.get_doc("User", frappe.session.user)
    customer = _customer_by_email(user.email)
    if not customer:
        return []
    default_name = frappe.db.get_value(
        "Customer", customer, "customer_primary_address"
    )
    out = []
    for name in _customer_addresses(customer):
        addr = frappe.db.get_value(
            "Address",
            name,
            [
                "name",
                "address_title",
                "address_line1",
                "address_line2",
                "city",
                "state",
                "pincode",
                "phone",
            ],
            as_dict=True,
        )
        if addr:
            addr["full_name"] = addr.pop("address_title")
            addr["is_default"] = addr["name"] == default_name
            out.append(addr)
    # default first, then most recently added
    out.sort(key=lambda a: (not a["is_default"]))
    return out


def _my_customer():
    """Customer linked to the logged-in shopper, or a clear error —
    every address function below needs this."""
    user = frappe.get_doc("User", frappe.session.user)
    customer = _customer_by_email(user.email)
    if not customer:
        frappe.throw(
            _("Please complete an order once before saving addresses")
        )
    return customer


def _validate_address_payload(address):
    required = [
        ("full_name", "Name"),
        ("address_line1", "Address"),
        ("city", "City"),
        ("state", "State"),
        ("pincode", "PIN Code"),
        ("phone", "Phone"),
    ]
    for field, label in required:
        if not (address.get(field) or "").strip():
            frappe.throw(_("{0} is required").format(_(label)))
    return {
        k: escape_html(str(v).strip()) if isinstance(v, str) else v
        for k, v in address.items()
    }


def _set_default_address(customer, address_name):
    """Single source of truth is Customer.customer_primary_address —
    is_primary_address is kept in sync across the customer's addresses
    for anything (reports, print formats) that still reads it directly."""
    frappe.db.set_value(
        "Customer",
        customer,
        "customer_primary_address",
        address_name,
        update_modified=False,
    )
    for name in _customer_addresses(customer):
        frappe.db.set_value(
            "Address",
            name,
            "is_primary_address",
            1 if name == address_name else 0,
            update_modified=False,
        )


@frappe.whitelist()
def add_my_address(address, make_default=False):
    """Add a saved address from My Account → Addresses. The very first
    address always becomes the default; later ones only if asked."""
    import json as _json

    _require_login()
    if isinstance(address, str):
        address = _json.loads(address)
    address = _validate_address_payload(address)

    customer = _my_customer()
    is_first = not _customer_addresses(customer)
    default_now = is_first or bool(
        make_default if isinstance(make_default, bool) else int(make_default)
    )

    doc = frappe.get_doc(
        {
            "doctype": "Address",
            "address_title": address["full_name"],
            "address_type": "Shipping",
            "address_line1": address["address_line1"],
            "address_line2": address.get("address_line2"),
            "city": address["city"],
            "state": address.get("state"),
            "pincode": address.get("pincode"),
            "country": "India",
            "phone": address.get("phone"),
            "email_id": frappe.session.user,
            "is_primary_address": 1 if default_now else 0,
            "is_shipping_address": 1,
            "links": [{"link_doctype": "Customer", "link_name": customer}],
        }
    )
    doc.flags.ignore_permissions = True
    doc.flags.ignore_mandatory = True
    doc.insert(ignore_permissions=True)
    if default_now:
        _set_default_address(customer, doc.name)
    return get_my_addresses()


@frappe.whitelist()
def update_my_address(name, address):
    """Edit one of the logged-in shopper's own saved addresses."""
    import json as _json

    _require_login()
    if isinstance(address, str):
        address = _json.loads(address)
    address = _validate_address_payload(address)

    customer = _my_customer()
    if name not in _customer_addresses(customer):
        frappe.throw(_("Not permitted"), frappe.PermissionError)

    doc = frappe.get_doc("Address", name)
    doc.address_title = address["full_name"]
    doc.address_line1 = address["address_line1"]
    doc.address_line2 = address.get("address_line2")
    doc.city = address["city"]
    doc.state = address.get("state")
    doc.pincode = address.get("pincode")
    doc.phone = address.get("phone")
    doc.flags.ignore_permissions = True
    doc.save(ignore_permissions=True)
    return get_my_addresses()


@frappe.whitelist()
def set_default_address(name):
    """Make one of the logged-in shopper's own addresses the default."""
    _require_login()
    customer = _my_customer()
    if name not in _customer_addresses(customer):
        frappe.throw(_("Not permitted"), frappe.PermissionError)
    _set_default_address(customer, name)
    return get_my_addresses()


@frappe.whitelist()
def remove_my_address(name):
    """Hide a saved address (soft delete) — past orders keep pointing
    at it fine either way, it just stops showing up here. Promotes
    another address to default if the removed one was it."""
    _require_login()
    customer = _my_customer()
    if name not in _customer_addresses(customer):
        frappe.throw(_("Not permitted"), frappe.PermissionError)

    was_default = (
        frappe.db.get_value("Customer", customer, "customer_primary_address")
        == name
    )
    frappe.db.set_value(
        "Address", name, "disabled", 1, update_modified=False
    )
    if was_default:
        remaining = _customer_addresses(customer)
        frappe.db.set_value(
            "Customer",
            customer,
            "customer_primary_address",
            remaining[0] if remaining else None,
            update_modified=False,
        )
        if remaining:
            frappe.db.set_value(
                "Address", remaining[0], "is_primary_address", 1,
                update_modified=False,
            )
    return get_my_addresses()


def _shipping_address(customer, payload):
    """Reuse an identical shipping address for the customer or make one."""
    existing = frappe.db.sql(
        """
        select a.name from `tabAddress` a
        join `tabDynamic Link` dl on dl.parent = a.name
            and dl.parenttype = 'Address'
        where dl.link_doctype = 'Customer' and dl.link_name = %s
            and a.address_line1 = %s and a.pincode = %s
        limit 1
        """,
        (customer, payload["address_line1"], payload.get("pincode") or ""),
    )
    if existing:
        return existing[0][0]

    address = frappe.get_doc(
        {
            "doctype": "Address",
            "address_title": payload["full_name"],
            "address_type": "Shipping",
            "address_line1": payload["address_line1"],
            "address_line2": payload.get("address_line2"),
            "city": payload["city"],
            "state": payload.get("state"),
            "pincode": payload.get("pincode"),
            "country": payload.get("country") or "India",
            "phone": payload.get("phone"),
            "email_id": payload.get("email"),
            "is_primary_address": 1,
            "is_shipping_address": 1,
            "links": [{"link_doctype": "Customer", "link_name": customer}],
        }
    )
    address.flags.ignore_permissions = True
    address.flags.ignore_mandatory = True
    address.insert(ignore_permissions=True)

    # first address becomes the customer's primary address
    if not frappe.db.get_value(
        "Customer", customer, "customer_primary_address"
    ):
        frappe.db.set_value(
            "Customer",
            customer,
            "customer_primary_address",
            address.name,
            update_modified=False,
        )
    return address.name


def _razorpay_credentials():
    """API keys — AdiWebstore Settings first, else the payments app's
    Razorpay Settings. Returns (key_id, key_secret) or (None, None)."""
    try:
        ws = frappe.get_doc("AdiWebstore Settings")
        if ws.razorpay_key_id and ws.razorpay_key_secret:
            return ws.razorpay_key_id, ws.get_password("razorpay_key_secret")
    except Exception:
        pass
    try:
        rs = frappe.get_doc("Razorpay Settings")
        if rs.api_key and rs.api_secret:
            return rs.api_key, rs.get_password("api_secret")
    except Exception:
        pass
    return None, None


def _create_razorpay_order(so):
    """Razorpay order for a submitted Sales Order → checkout payload
    for the browser widget. None when keys aren't configured."""
    key_id, key_secret = _razorpay_credentials()
    if not (key_id and key_secret):
        return None
    import razorpay

    client = razorpay.Client(auth=(key_id, key_secret))
    rp_order = client.order.create(
        {
            "amount": int(round(so.grand_total * 100)),  # paise
            "currency": so.currency or "INR",
            "receipt": so.name,
            "notes": {"sales_order": so.name},
        }
    )
    so.db_set("razorpay_order_id", rp_order["id"], update_modified=False)
    so.db_set("webstore_payment_status", "Pending", update_modified=False)
    return {
        "key": key_id,
        "order_id": rp_order["id"],
        "amount": rp_order["amount"],
        "currency": rp_order["currency"],
    }


@frappe.whitelist()
def confirm_razorpay_payment(
    order, razorpay_order_id, razorpay_payment_id, razorpay_signature
):
    """Called by the checkout page after Razorpay reports success.
    Verifies the signature, marks the order paid and books a submitted
    Payment Entry against it."""
    from frappe.utils import nowdate

    _require_login()
    so = frappe.get_doc("Sales Order", order)
    if so.razorpay_order_id != razorpay_order_id:
        frappe.throw(_("Payment does not match this order"))

    key_id, key_secret = _razorpay_credentials()
    import razorpay

    client = razorpay.Client(auth=(key_id, key_secret))
    try:
        client.utility.verify_payment_signature(
            {
                "razorpay_order_id": razorpay_order_id,
                "razorpay_payment_id": razorpay_payment_id,
                "razorpay_signature": razorpay_signature,
            }
        )
    except Exception:
        frappe.throw(_("Payment signature verification failed"))

    # the order stayed a draft until this exact moment — payment is
    # verified now, so confirm the sale for real. A submit-time failure
    # (e.g. a stock validation) must not hide that the payment succeeded.
    submitted = so.docstatus == 1
    if not submitted:
        try:
            so.flags.ignore_permissions = True
            so.submit()
            submitted = True
        except Exception:
            frappe.log_error(
                frappe.get_traceback(),
                f"webstore: could not auto-submit {so.name} after Razorpay payment",
            )

    so.db_set("webstore_payment_status", "Paid", update_modified=False)
    so.add_comment(
        "Comment",
        _("Razorpay payment received: {0}").format(razorpay_payment_id),
    )
    if not submitted:
        so.add_comment(
            "Comment",
            _(
                "Payment succeeded but the order could not be auto-submitted "
                "— please review and submit it manually."
            ),
        )

    # book the money — never lose the payment record even if this fails.
    # The signature check above is the security gate; accounting docs
    # need elevated permissions the shopper doesn't have.
    payment_entry = None
    session_user = frappe.session.user
    if submitted:
        try:
            from erpnext.accounts.doctype.payment_entry.payment_entry import (
                get_payment_entry,
            )

            frappe.set_user("Administrator")
            pe = get_payment_entry("Sales Order", so.name)
            pe.mode_of_payment = (
                "Razorpay"
                if frappe.db.exists("Mode of Payment", "Razorpay")
                else pe.mode_of_payment
            )
            pe.reference_no = razorpay_payment_id
            pe.reference_date = nowdate()
            pe.flags.ignore_permissions = True
            pe.insert(ignore_permissions=True)
            pe.submit()
            payment_entry = pe.name
        except Exception:
            frappe.log_error(
                frappe.get_traceback(),
                f"webstore: Payment Entry failed for {so.name}",
            )
        finally:
            frappe.set_user(session_user)
    frappe.db.commit()
    return {"paid": True, "payment_entry": payment_entry}


@frappe.whitelist()
def verify_manual_payment(sales_order):
    """Desk action (custom button on Sales Order): confirm a manually
    paid order — UPI, Bank Transfer, Other — where nothing calls back
    automatically like Razorpay does. Books a submitted Payment Entry
    and marks the order Paid, same end state as the Razorpay flow."""
    from frappe.utils import nowdate

    so = frappe.get_doc("Sales Order", sales_order)
    if not so.has_permission("write"):
        frappe.throw(_("Not permitted"), frappe.PermissionError)
    if so.docstatus != 1:
        frappe.throw(_("The order must be submitted first"))
    if so.webstore_payment_status == "Paid":
        frappe.throw(_("This order is already marked Paid"))

    so.db_set("webstore_payment_status", "Paid", update_modified=False)
    so.add_comment(
        "Comment",
        _("Payment verified manually via Desk by {0}").format(
            frappe.session.user
        ),
    )

    # book the money — never lose the payment record even if this fails,
    # same reasoning as the Razorpay confirmation above
    payment_entry = None
    try:
        from erpnext.accounts.doctype.payment_entry.payment_entry import (
            get_payment_entry,
        )

        pe = get_payment_entry("Sales Order", so.name)
        pe.reference_no = so.webstore_payment_reference or so.name
        pe.reference_date = nowdate()
        pe.insert()
        pe.submit()
        payment_entry = pe.name
    except Exception:
        frappe.log_error(
            frappe.get_traceback(),
            f"webstore: manual Payment Entry failed for {so.name}",
        )
    frappe.db.commit()
    return {"paid": True, "payment_entry": payment_entry}


@frappe.whitelist(allow_guest=True)
def place_order(
    items,
    customer,
    payment_method=None,
    existing_order=None,
    payment_reference=None,
    payment_proof=None,
    coupon_code=None,
):
    """Create (or update) a Sales Order from the SPA cart + checkout form.

    items:          [{"item_code": ..., "qty": ...}]
    customer:       {full_name, email, phone, address_line1,
                     address_line2, city, state, pincode, notes}
    payment_method: row id of an enabled AdiWebstore payment method
                    (required when methods are configured)
    existing_order: name of a draft Sales Order from a previous, abandoned
                     attempt (e.g. Razorpay was cancelled) — reused and
                     updated in place instead of creating a duplicate.
    payment_reference / payment_proof: UTR text (optional) / uploaded
                     screenshot URL (required) for the UPI method.

    Prices always come from the shop price list on the server — the
    client's displayed prices are never trusted. The AdiWebstore
    shipping rule is applied so the order totals include shipping.

    Razorpay orders stay a draft until the payment is actually confirmed
    (see confirm_razorpay_payment) — every other method submits right
    away, same as before.

    Guests can browse and cart, but ordering needs an account — the
    checkout page shows a login wall and this enforces it server-side.
    """
    import json as _json

    from frappe.utils import add_days, flt, fmt_money, nowdate

    _require_login()

    if isinstance(items, str):
        items = _json.loads(items)
    if isinstance(customer, str):
        customer = _json.loads(customer)

    # -------- validate the cart --------
    if not items or not isinstance(items, list):
        frappe.throw(_("Your cart is empty"))
    if len(items) > 50:
        frappe.throw(_("Too many items in one order"))

    prices = _shop_prices()
    order_items = []
    for row in items:
        code = row.get("item_code")
        qty = min(max(flt(row.get("qty") or 1), 1), 99)
        if not frappe.db.exists(
            "Website Item", {"item_code": code, "published": 1}
        ):
            frappe.throw(_("Item {0} is not available").format(code))
        price = prices.get(code)
        if not price:
            frappe.throw(
                _("{0} has no price yet — please order it via Contact Us").format(
                    code
                )
            )
        order_items.append(
            {"item_code": code, "qty": qty, "rate": price["rate"]}
        )
    cart_subtotal = sum(row["rate"] * row["qty"] for row in order_items)

    # -------- validate the payment method --------
    # COD needs the cart total to know whether it's even offered
    methods = _payment_methods(cart_subtotal)
    method = None
    if methods:
        method = next(
            (m for m in methods if m["id"] == payment_method), None
        )
        if not method:
            frappe.throw(_("Please select a payment method"))

    payment_reference = (payment_reference or "").strip()
    payment_proof = (payment_proof or "").strip()
    if method and method.get("payment_type") == "UPI":
        if not payment_proof:
            frappe.throw(_("Please attach a screenshot of the UPI payment"))

    # -------- validate the form --------
    # picking a saved address skips the address fields entirely
    using_saved_address = bool(customer.get("address_name"))
    required = [
        ("full_name", "Name"),
        ("email", "Email"),
        ("phone", "Phone"),
    ]
    if not using_saved_address:
        required += [
            ("address_line1", "Address"),
            ("city", "City"),
            # India Compliance requires a valid state on Indian addresses
            ("state", "State"),
            ("pincode", "PIN Code"),
        ]
    for field, label in required:
        if not (customer.get(field) or "").strip():
            frappe.throw(_("{0} is required").format(_(label)))
    from frappe.utils import validate_email_address

    validate_email_address(customer["email"], throw=True)
    customer = {
        k: escape_html(str(v).strip()) if isinstance(v, str) else v
        for k, v in customer.items()
    }

    # basic abuse guard, same pattern as sign_up/subscribe
    if frappe.db.get_creation_count("Sales Order", 60) > 100:
        frappe.throw(_("Too many orders right now, please try again later"))

    # -------- customer / address / order --------
    customer_name = _find_or_create_customer(
        customer["full_name"], customer["email"], customer.get("phone")
    )
    if using_saved_address:
        address = customer["address_name"]
        if address not in _customer_addresses(customer_name):
            frappe.throw(_("Please select a valid saved address"))
    else:
        address = _shipping_address(customer_name, customer)

    delivery = add_days(nowdate(), int(_webstore("delivery_days", 7)))
    is_razorpay = bool(method and method.get("payment_type") == "Razorpay")

    # coupon: re-validate server-side (never trust the client's cached
    # discount) — an invalid/expired/stale code is just dropped, not a
    # hard failure, so a coupon that expired mid-checkout doesn't block
    # the order
    coupon_code = (coupon_code or "").strip() or None
    if coupon_code:
        try:
            validate_coupon_code(coupon_code)
        except Exception:
            coupon_code = None

    payload = {
        # explicit title — server-side inserts don't resolve the
        # "{customer_name}" template, and the portal shows it raw
        "title": customer["full_name"],
        "company": _webstore(
            "company",
            frappe.db.get_single_value("Webshop Settings", "company")
            or frappe.defaults.get_global_default("company"),
        ),
        "customer": customer_name,
        "order_type": "Sales",
        "transaction_date": nowdate(),
        "delivery_date": delivery,
        "selling_price_list": _shop_price_list(),
        "customer_address": address,
        "shipping_address_name": address,
        "contact_email": customer["email"],
        "contact_mobile": customer.get("phone"),
        # ERPNext applies the rule on validate → shipping charge row
        "shipping_rule": _webstore("shipping_rule"),
        "webstore_payment_method": method["title"] if method else None,
        "webstore_payment_reference": payment_reference or None,
        "webstore_payment_proof": payment_proof or None,
        # ERPNext's own pricing rule engine applies the linked discount
        # on validate() — this just points it at the coupon
        "coupon_code": coupon_code,
    }

    # a cancelled Razorpay attempt leaves a draft behind — reuse and
    # update it instead of creating a second Sales Order for the same cart
    reused_draft = None
    if existing_order:
        candidate = frappe.get_doc("Sales Order", existing_order)
        if candidate.docstatus == 0 and candidate.customer == customer_name:
            reused_draft = candidate

    if reused_draft:
        so = reused_draft
        so.update(payload)
        so.set("items", [])
        so.set("taxes", [])
    else:
        so = frappe.get_doc({"doctype": "Sales Order", **payload})

    for row in order_items:
        so.append(
            "items",
            {
                "item_code": row["item_code"],
                "qty": row["qty"],
                "rate": row["rate"],
                "delivery_date": delivery,
            },
        )
    # taxes / tax category as configured for the shipping address
    # (Tax Rules + India Compliance decide; books are usually nil-rated)
    try:
        from erpnext.accounts.party import get_party_details

        party_details = get_party_details(
            party=customer_name,
            party_type="Customer",
            company=so.company,
            posting_date=nowdate(),
            doctype="Sales Order",
            party_address=address,
            shipping_address=address,
            ignore_permissions=True,
        )
        if party_details.get("tax_category"):
            so.tax_category = party_details.tax_category
        if party_details.get("taxes_and_charges"):
            so.taxes_and_charges = party_details.taxes_and_charges
            from erpnext.controllers.accounts_controller import (
                get_taxes_and_charges,
            )

            gst_inclusive = _webstore_flag("gst_included_in_price", 1)
            for row in get_taxes_and_charges(
                "Sales Taxes and Charges Template",
                party_details.taxes_and_charges,
            ) or []:
                # this template holds only the GST rows (cgst/sgst/igst) —
                # the shipping charge is applied separately below, via
                # so.shipping_rule, and must stay additive.
                row["included_in_print_rate"] = 1 if gst_inclusive else 0
                so.append("taxes", row)
    except Exception:
        frappe.log_error(
            frappe.get_traceback(), "webstore: address tax lookup failed"
        )

    # Cash on Delivery fee — tiered by cart total, configured under
    # AdiWebstore Settings → Cash on Delivery
    if method and method.get("payment_type") == "Cash on Delivery":
        cod_tier = _cod_charge(cart_subtotal)
        if cod_tier:
            so.append(
                "taxes",
                {
                    "charge_type": "Actual",
                    "account_head": cod_tier.account_head,
                    "description": cod_tier.charge_name or "COD Charges",
                    "tax_amount": cod_tier.charge_amount,
                },
            )

    so.flags.ignore_permissions = True
    if reused_draft:
        so.save(ignore_permissions=True)
    else:
        so.insert(ignore_permissions=True)
    if is_razorpay:
        # stays a draft — confirm_razorpay_payment submits it once the
        # payment is actually verified, so a cancelled/abandoned gateway
        # never leaves a confirmed sale behind
        so.db_set("webstore_payment_status", "Pending", update_modified=False)
    else:
        # every other method is paid/confirmed up front (COD, UPI with
        # proof, bank transfer, ...) — submit right away like before
        so.submit()
    if customer.get("notes"):
        so.add_comment("Comment", _("Customer note: {0}").format(customer["notes"]))
    if method:
        so.add_comment(
            "Comment", _("Payment method chosen on website: {0}").format(method["title"])
        )
    _clear_saved_cart(customer_name)
    frappe.db.commit()

    # online payment: hand the browser a Razorpay checkout session
    razorpay_checkout = None
    if method and method.get("payment_type") == "Razorpay":
        try:
            razorpay_checkout = _create_razorpay_order(so)
        except Exception:
            frappe.log_error(
                frappe.get_traceback(),
                f"webstore: razorpay order failed for {so.name}",
            )

    shipping_amount = flt(so.total_taxes_and_charges)
    return {
        "razorpay": razorpay_checkout,
        "order": so.name,
        "net_total": so.net_total,
        "shipping": shipping_amount,
        "formatted_shipping": fmt_money(shipping_amount, currency=so.currency),
        "grand_total": so.grand_total,
        "formatted_total": fmt_money(so.grand_total, currency=so.currency),
        "delivery_date": str(delivery),
        "payment_method": method,
    }


#
# Admin Panel (Next.js /admin) — everything below is gated by
# _require_desk_access(), the same "System User" check the navbar
# already uses to decide whether to show the Admin Panel / Desk links.
#


@frappe.whitelist()
def admin_dashboard_stats():
    """Sales overview for the Admin Panel dashboard."""
    from frappe.utils import add_days, flt, fmt_money, nowdate

    _require_admin("sales")

    total_sales = flt(
        frappe.db.sql(
            "select sum(grand_total) from `tabSales Order` where docstatus = 1"
        )[0][0]
    )
    orders_count = frappe.db.count("Sales Order", {"docstatus": 1})
    pending_payment_count = frappe.db.count(
        "Sales Order",
        {
            "docstatus": 1,
            "webstore_payment_status": ["!=", "Paid"],
            "webstore_payment_method": ["is", "set"],
        },
    )
    customers_count = frappe.db.count("Customer")

    today = nowdate()
    today_orders_count = frappe.db.count(
        "Sales Order", {"docstatus": ["<", 2], "transaction_date": today}
    )
    today_sales = flt(
        frappe.db.sql(
            "select sum(grand_total) from `tabSales Order` where docstatus = 1 and transaction_date = %s",
            today,
        )[0][0]
    )

    since = add_days(nowdate(), -13)
    daily = frappe.db.sql(
        """
        select transaction_date, sum(grand_total)
        from `tabSales Order`
        where docstatus = 1 and transaction_date >= %s
        group by transaction_date
        """,
        since,
    )
    daily_map = {str(d): flt(total) for d, total in daily}
    trend = [
        {
            "date": str(add_days(since, i)),
            "total": daily_map.get(str(add_days(since, i)), 0),
        }
        for i in range(14)
    ]

    recent = frappe.get_all(
        "Sales Order",
        filters={"docstatus": ["<", 2]},
        fields=[
            "name",
            "customer_name",
            "transaction_date",
            "grand_total",
            "currency",
            "status",
            "webstore_payment_status",
        ],
        order_by="creation desc",
        limit=10,
    )

    return {
        "total_sales": total_sales,
        "formatted_total_sales": fmt_money(total_sales, currency="INR"),
        "orders_count": orders_count,
        "pending_payment_count": pending_payment_count,
        "customers_count": customers_count,
        "today_orders_count": today_orders_count,
        "today_sales": today_sales,
        "formatted_today_sales": fmt_money(today_sales, currency="INR"),
        "trend": trend,
        "recent_orders": [
            {
                "name": r.name,
                "customer_name": r.customer_name,
                "date": str(r.transaction_date),
                "grand_total": r.grand_total,
                "formatted_total": fmt_money(
                    r.grand_total, currency=r.currency or "INR"
                ),
                "status": r.status,
                "payment_status": r.webstore_payment_status,
            }
            for r in recent
        ],
    }


@frappe.whitelist()
def admin_list_item_groups():
    """All Item Groups, for the item form's group picker (unlike the
    storefront's _website_groups, not filtered to show_in_website)."""
    _require_admin("sales")
    return frappe.get_all(
        "Item Group",
        fields=["name", "item_group_name"],
        order_by="item_group_name asc",
    )


@frappe.whitelist()
def admin_item_groups_overview():
    """All Item Groups for the admin Items page's "Item Groups" tab —
    Hindi name, image, item counts and website visibility, editable
    from the storefront's admin panel instead of Desk."""
    _require_admin("sales")
    groups = frappe.get_all(
        "Item Group",
        # exclude the tree root ("All Item Groups") — an internal anchor
        # node, never a real book category
        filters={"parent_item_group": ("!=", "")},
        fields=[
            "name",
            "item_group_name",
            "group_name_hi",
            "image",
            "show_in_website",
            "is_group",
        ],
        order_by="item_group_name asc",
    )
    counts = dict(
        frappe.db.sql(
            "select item_group, count(*) from `tabItem` "
            "where disabled=0 group by item_group"
        )
    )
    for g in groups:
        g["item_count"] = counts.get(g["name"], 0)
    return groups


@frappe.whitelist()
def admin_save_item_group(item_group_name, name=None, group_name_hi=None, image=None, show_in_website=None):
    """Create or update a book category from the admin panel. Renaming
    an existing group's name cascades to every Item in it — Item
    Group's autoname is field:item_group_name, so a plain save() here
    triggers Frappe's normal rename-on-save handling."""
    _require_admin("sales")
    item_group_name = (item_group_name or "").strip()
    if not item_group_name:
        frappe.throw(_("Group name is required"))

    if name:
        doc = frappe.get_doc("Item Group", name)
    else:
        if frappe.db.exists("Item Group", item_group_name):
            frappe.throw(
                _("A group named {0} already exists").format(item_group_name)
            )
        doc = frappe.new_doc("Item Group")
        doc.parent_item_group = "All Item Groups"
        doc.is_group = 0

    doc.item_group_name = item_group_name
    doc.group_name_hi = group_name_hi or ""
    doc.image = image or None
    if show_in_website is not None:
        doc.show_in_website = frappe.utils.cint(show_in_website)
    doc.save(ignore_permissions=True)
    frappe.db.commit()
    return {"name": doc.name}


@frappe.whitelist()
def admin_list_group_items(item_group):
    """Items in one group, for the Item Groups tab's expandable row."""
    _require_admin("sales")
    return frappe.get_all(
        "Item",
        filters={"item_group": item_group, "disabled": 0},
        fields=["item_code", "item_name", "image"],
        order_by="item_name asc",
    )


@frappe.whitelist()
def admin_move_item_group(item_code, item_group):
    """Reassign a single item to a different group — used when an
    admin unchecks an item under a group and picks where it should
    move instead."""
    _require_admin("sales")
    if not frappe.db.exists("Item Group", item_group):
        frappe.throw(_("Unknown item group: {0}").format(item_group))
    doc = frappe.get_doc("Item", item_code)
    doc.item_group = item_group
    doc.save(ignore_permissions=True)
    frappe.db.commit()
    return {"item_code": doc.name, "item_group": doc.item_group}


@frappe.whitelist()
def admin_list_items(search=None, start=0, page_length=20):
    """Item list for the Admin Panel — search by name/code, paginated."""
    _require_admin("sales")
    start = int(start)
    page_length = min(int(page_length), 100)

    if search:
        like = f"%{search}%"
        or_filters = {
            "item_code": ["like", like],
            "item_name": ["like", like],
        }
        total_count = frappe.db.sql(
            """select count(*) from `tabItem`
               where item_code like %(s)s or item_name like %(s)s""",
            {"s": like},
        )[0][0]
    else:
        or_filters = None
        total_count = frappe.db.count("Item")

    rows = frappe.get_all(
        "Item",
        or_filters=or_filters,
        fields=["name", "item_name", "item_group", "image", "disabled"],
        order_by="modified desc",
        start=start,
        page_length=page_length,
    )
    codes = [r.name for r in rows]
    prices = _shop_prices()
    published = (
        dict(
            frappe.get_all(
                "Website Item",
                filters={"item_code": ["in", codes]},
                fields=["item_code", "published"],
                as_list=True,
            )
        )
        if codes
        else {}
    )

    return {
        "total_count": total_count,
        "items": [
            {
                "item_code": r.name,
                "item_name": r.item_name,
                "item_group": r.item_group,
                "image": r.image,
                "disabled": r.disabled,
                "published": bool(published.get(r.name)),
                "formatted_price": (prices.get(r.name) or {}).get("formatted"),
            }
            for r in rows
        ],
    }


@frappe.whitelist()
def admin_get_item(item_code):
    """Full detail of one Item + its Website Item, for the Admin Panel
    edit form — the two doctypes get_shop_product reads from."""
    _require_admin("sales")
    if not frappe.db.exists("Item", item_code):
        frappe.throw(_("Item not found"), frappe.DoesNotExistError)
    item = frappe.get_doc("Item", item_code)
    wi_name = frappe.db.exists("Website Item", {"item_code": item_code})
    wi = frappe.get_doc("Website Item", wi_name) if wi_name else None
    price = _shop_prices().get(item_code)

    return {
        "item_code": item.item_code,
        "item_name": item.item_name,
        "item_name_hi": item.get("item_name_hi"),
        "description": item.description,
        "image": item.image,
        "item_group": item.item_group,
        "stock_uom": item.stock_uom,
        "gst_hsn_code": item.get("gst_hsn_code"),
        "disabled": item.disabled,
        "published": bool(wi and wi.published),
        "short_description": wi.short_description if wi else None,
        "web_long_description": wi.web_long_description if wi else None,
        "price": price.get("rate") if price else None,
    }


@frappe.whitelist()
def admin_save_item(item, item_code=None):
    """Create or update a book from the Admin Panel — writes both the
    Item (stock/master data) and its Website Item (storefront listing)
    plus the shop price list rate, matching how get_shop_product and
    the checkout flow read them back."""
    import json as _json

    _require_admin("sales")
    if isinstance(item, str):
        item = _json.loads(item)

    required = ["item_name", "item_group"]
    if not item_code:
        # India Compliance requires a valid HSN/SAC code on new items
        required += ["item_code", "gst_hsn_code"]
    for field in required:
        if not (item.get(field) or "").strip():
            frappe.throw(
                _("{0} is required").format(field.replace("_", " ").title())
            )

    is_new = not item_code
    code = (item_code or item["item_code"]).strip()

    if is_new:
        if frappe.db.exists("Item", code):
            frappe.throw(_("Item code {0} already exists").format(code))
        doc = frappe.get_doc(
            {
                "doctype": "Item",
                "item_code": code,
                "item_name": item["item_name"],
                "item_name_hi": item.get("item_name_hi"),
                "item_group": item["item_group"],
                "stock_uom": item.get("stock_uom") or "Nos",
                "is_stock_item": 1,
                "description": item.get("description"),
                "image": item.get("image"),
                "gst_hsn_code": item.get("gst_hsn_code"),
            }
        )
        company = _webstore(
            "company",
            frappe.db.get_single_value("Webshop Settings", "company")
            or frappe.defaults.get_global_default("company"),
        )
        default_warehouse = frappe.db.get_single_value(
            "Stock Settings", "default_warehouse"
        )
        if company and default_warehouse:
            doc.append(
                "item_defaults",
                {"company": company, "default_warehouse": default_warehouse},
            )
        doc.flags.ignore_permissions = True
        doc.insert(ignore_permissions=True)
    else:
        if not frappe.db.exists("Item", code):
            frappe.throw(_("Item not found"), frappe.DoesNotExistError)
        doc = frappe.get_doc("Item", code)
        doc.item_name = item["item_name"]
        doc.item_name_hi = item.get("item_name_hi")
        doc.item_group = item["item_group"]
        if item.get("stock_uom"):
            doc.stock_uom = item["stock_uom"]
        doc.description = item.get("description")
        if item.get("image"):
            doc.image = item["image"]
        if item.get("gst_hsn_code"):
            doc.gst_hsn_code = item["gst_hsn_code"]
        doc.flags.ignore_permissions = True
        doc.save(ignore_permissions=True)

    # Website Item — the storefront listing
    wi_name = frappe.db.exists("Website Item", {"item_code": code})
    wi = (
        frappe.get_doc("Website Item", wi_name)
        if wi_name
        else frappe.get_doc({"doctype": "Website Item", "item_code": code})
    )
    wi.web_item_name = item["item_name"]
    wi.item_group = item["item_group"]
    wi.short_description = item.get("short_description")
    wi.web_long_description = item.get("web_long_description") or item.get(
        "description"
    )
    if item.get("image"):
        wi.website_image = item["image"]
    wi.published = 1 if item.get("published") else 0
    wi.flags.ignore_permissions = True
    wi.flags.ignore_mandatory = True
    if wi.is_new():
        wi.insert(ignore_permissions=True)
    else:
        wi.save(ignore_permissions=True)

    # price on the shop's configured price list
    price = item.get("price")
    if price not in (None, ""):
        price_list = _shop_price_list()
        existing_price = frappe.db.exists(
            "Item Price",
            {"item_code": code, "price_list": price_list, "selling": 1},
        )
        if existing_price:
            frappe.db.set_value(
                "Item Price", existing_price, "price_list_rate", price
            )
        else:
            frappe.get_doc(
                {
                    "doctype": "Item Price",
                    "item_code": code,
                    "price_list": price_list,
                    "selling": 1,
                    "currency": frappe.db.get_value(
                        "Price List", price_list, "currency"
                    )
                    or "INR",
                    "price_list_rate": price,
                }
            ).insert(ignore_permissions=True)

    frappe.db.commit()
    frappe.clear_cache()
    return admin_get_item(code)


@frappe.whitelist()
def admin_list_orders(
    search=None,
    status=None,
    quick_filter=None,
    from_date=None,
    to_date=None,
    sort_by="creation",
    sort_order="desc",
    start=0,
    page_length=20,
):
    """Sales Order list for the Admin Panel — every order, not just the
    logged-in user's own (unlike get_portal_list / get_order_detail)."""
    from frappe.utils import fmt_money, nowdate

    _require_admin("sales")
    start = int(start)
    page_length = min(int(page_length), 100)

    conditions = ["docstatus < 2"]
    params = {}
    if status:
        conditions.append("status = %(status)s")
        params["status"] = status
    if search:
        conditions.append("(name like %(search)s or customer_name like %(search)s)")
        params["search"] = f"%{search}%"
    if quick_filter == "today":
        conditions.append("transaction_date = %(today)s")
        params["today"] = nowdate()
    elif quick_filter == "pending_payment":
        conditions.append(
            "webstore_payment_method is not null and webstore_payment_method != ''"
            " and (webstore_payment_status is null or webstore_payment_status != 'Paid')"
        )
    if from_date:
        conditions.append("transaction_date >= %(from_date)s")
        params["from_date"] = from_date
    if to_date:
        conditions.append("transaction_date <= %(to_date)s")
        params["to_date"] = to_date
    where = " and ".join(conditions)

    total_count = frappe.db.sql(
        f"select count(*) from `tabSales Order` where {where}", params
    )[0][0]

    sort_field = sort_by if sort_by in ("creation", "transaction_date", "grand_total") else "creation"
    sort_dir = "asc" if str(sort_order).lower() == "asc" else "desc"

    rows = frappe.db.sql(
        f"""
        select name, customer_name, transaction_date, grand_total, currency,
            status, webstore_payment_method, webstore_payment_status, docstatus
        from `tabSales Order`
        where {where}
        order by {sort_field} {sort_dir}
        limit %(page_length)s offset %(start)s
        """,
        {**params, "page_length": page_length, "start": start},
        as_dict=True,
    )
    return {
        "total_count": total_count,
        "orders": [
            {
                "name": r.name,
                "customer_name": r.customer_name,
                "date": str(r.transaction_date),
                "grand_total": r.grand_total,
                "formatted_total": fmt_money(
                    r.grand_total, currency=r.currency or "INR"
                ),
                "status": r.status,
                "docstatus": r.docstatus,
                "payment_method": r.webstore_payment_method,
                "payment_status": r.webstore_payment_status,
            }
            for r in rows
        ],
    }


@frappe.whitelist()
def admin_get_order_detail(name):
    """Same shape as get_order_detail, for any order — Admin Panel
    staff aren't restricted to their own orders."""
    _require_admin("sales")
    if not frappe.db.exists("Sales Order", name):
        frappe.throw(_("Order not found"), frappe.DoesNotExistError)
    return _build_order_detail(frappe.get_doc("Sales Order", name))


@frappe.whitelist()
def admin_list_customers(search=None, start=0, page_length=20):
    """Customer list for the Admin Panel, with lifetime order stats."""
    from frappe.utils import fmt_money

    _require_admin("sales")
    start = int(start)
    page_length = min(int(page_length), 100)

    or_filters = (
        {
            "customer_name": ["like", f"%{search}%"],
            "email_id": ["like", f"%{search}%"],
        }
        if search
        else None
    )
    if search:
        like = f"%{search}%"
        total_count = frappe.db.sql(
            """select count(*) from `tabCustomer`
               where customer_name like %(s)s or email_id like %(s)s""",
            {"s": like},
        )[0][0]
    else:
        total_count = frappe.db.count("Customer")

    rows = frappe.get_all(
        "Customer",
        or_filters=or_filters,
        fields=["name", "customer_name", "customer_group", "mobile_no", "email_id"],
        order_by="modified desc",
        start=start,
        page_length=page_length,
    )
    names = [r.name for r in rows]
    order_stats = {}
    if names:
        for customer, count, total in frappe.db.sql(
            """
            select customer, count(*), sum(grand_total)
            from `tabSales Order`
            where docstatus = 1 and customer in %(names)s
            group by customer
            """,
            {"names": names},
        ):
            order_stats[customer] = {"count": count, "total": total or 0}

    return {
        "total_count": total_count,
        "customers": [
            {
                "name": r.name,
                "customer_name": r.customer_name,
                "customer_group": r.customer_group,
                "mobile_no": r.mobile_no,
                "email_id": r.email_id,
                "orders_count": order_stats.get(r.name, {}).get("count", 0),
                "formatted_total_spent": fmt_money(
                    order_stats.get(r.name, {}).get("total", 0), currency="INR"
                ),
            }
            for r in rows
        ],
    }


#
# Admin Panel — order actions, shipments, customers, stock, accounting.
#


@frappe.whitelist()
def admin_cancel_order(name):
    """Cancel a submitted Sales Order. ERPNext's own on_cancel checks
    still apply — e.g. a submitted Delivery Note/Payment Entry against
    it must be cancelled first, and that error surfaces as-is."""
    _require_admin("sales")
    so = frappe.get_doc("Sales Order", name)
    if so.docstatus != 1:
        frappe.throw(_("Only a submitted order can be cancelled"))
    so.flags.ignore_permissions = True
    so.cancel()
    frappe.db.commit()
    return _build_order_detail(so)


@frappe.whitelist()
def admin_create_delivery_note(sales_order):
    """Create + submit a Delivery Note for whatever is still undelivered
    on this Sales Order (ERPNext's own mapper decides what's left)."""
    from frappe.utils import nowdate, nowtime

    from erpnext.selling.doctype.sales_order.sales_order import (
        make_delivery_note,
    )

    _require_admin("sales")
    so = frappe.get_doc("Sales Order", sales_order)
    if so.docstatus != 1:
        frappe.throw(_("The order must be submitted first"))

    dn = make_delivery_note(sales_order)
    if not dn.get("items"):
        frappe.throw(_("Nothing left to deliver for this order"))

    warehouse = frappe.db.get_single_value("Stock Settings", "default_warehouse")
    for item in dn.items:
        if not item.warehouse:
            item.warehouse = warehouse
    dn.posting_date = nowdate()
    dn.posting_time = nowtime()
    dn.flags.ignore_permissions = True
    dn.insert(ignore_permissions=True)
    dn.submit()
    frappe.db.commit()
    return {"delivery_note": dn.name}


@frappe.whitelist()
def admin_create_shipment(delivery_note, package_details=None):
    """Book a Shiprocket shipment straight from a Delivery Note (no
    separate Shipment doc — adi_shipment's simpler direct path)."""
    _require_admin("sales")
    if not frappe.db.exists("Delivery Note", delivery_note):
        frappe.throw(_("Delivery Note not found"), frappe.DoesNotExistError)

    try:
        from adi_shipment.api.shiprocket import create_shipment_from_dn
    except ImportError:
        frappe.throw(_("Shipment booking is not available on this site"))

    try:
        result = create_shipment_from_dn(delivery_note, package_details)
    except Exception:
        frappe.log_error(
            frappe.get_traceback(),
            f"webstore: shipment booking failed for {delivery_note}",
        )
        raise
    frappe.db.commit()
    return result


@frappe.whitelist()
def admin_list_customer_groups():
    _require_admin("sales")
    return frappe.get_all("Customer Group", fields=["name"], order_by="name asc")


@frappe.whitelist()
def admin_list_territories():
    _require_admin("sales")
    return frappe.get_all("Territory", fields=["name"], order_by="name asc")


@frappe.whitelist()
def admin_get_customer(name):
    _require_admin("sales")
    if not frappe.db.exists("Customer", name):
        frappe.throw(_("Customer not found"), frappe.DoesNotExistError)
    c = frappe.get_doc("Customer", name)
    return {
        "name": c.name,
        "customer_name": c.customer_name,
        "customer_group": c.customer_group,
        "territory": c.territory,
        "mobile_no": c.mobile_no,
        "email_id": c.email_id,
    }


@frappe.whitelist()
def admin_update_customer(name, customer):
    """Edit a customer's core details from the Admin Panel."""
    import json as _json

    _require_admin("sales")
    if isinstance(customer, str):
        customer = _json.loads(customer)
    if not (customer.get("customer_name") or "").strip():
        frappe.throw(_("Customer name is required"))

    c = frappe.get_doc("Customer", name)
    c.customer_name = customer["customer_name"]
    c.customer_group = customer.get("customer_group") or c.customer_group
    c.territory = customer.get("territory") or c.territory
    c.mobile_no = customer.get("mobile_no")
    c.email_id = customer.get("email_id")
    c.flags.ignore_permissions = True
    c.save(ignore_permissions=True)
    frappe.db.commit()
    return admin_get_customer(name)


@frappe.whitelist()
def admin_stock_levels(search=None, start=0, page_length=50):
    """Stock on hand per item, for the Admin Panel Stock page."""
    _require_admin("stock")
    start = int(start)
    page_length = min(int(page_length), 100)

    conditions = ["b.actual_qty != 0"]
    params = {}
    if search:
        conditions.append("(i.item_code like %(search)s or i.item_name like %(search)s)")
        params["search"] = f"%{search}%"
    where = " and ".join(conditions)

    total_count = frappe.db.sql(
        f"""
        select count(*)
        from `tabBin` b
        join `tabItem` i on i.name = b.item_code
        where {where}
        """,
        params,
    )[0][0]

    rows = frappe.db.sql(
        f"""
        select b.item_code, i.item_name, b.warehouse, b.actual_qty
        from `tabBin` b
        join `tabItem` i on i.name = b.item_code
        where {where}
        order by i.modified desc
        limit %(page_length)s offset %(start)s
        """,
        {**params, "page_length": page_length, "start": start},
        as_dict=True,
    )
    return {
        "total_count": total_count,
        "rows": [
            {
                "item_code": r.item_code,
                "item_name": r.item_name,
                "warehouse": r.warehouse,
                "actual_qty": r.actual_qty,
            }
            for r in rows
        ],
    }


@frappe.whitelist()
def admin_list_stock_entries(start=0, page_length=20):
    _require_admin("stock")
    start = int(start)
    page_length = min(int(page_length), 100)
    total_count = frappe.db.count("Stock Entry", {"docstatus": 1})
    rows = frappe.get_all(
        "Stock Entry",
        filters={"docstatus": 1},
        fields=["name", "stock_entry_type", "posting_date", "total_outgoing_value"],
        order_by="posting_date desc, creation desc",
        start=start,
        page_length=page_length,
    )
    return {"total_count": total_count, "entries": rows}


MAX_BULK_STOCK_ROWS = 500


@frappe.whitelist()
def admin_bulk_lookup_items(item_codes):
    """Resolve a batch of item codes for the bulk stock form / CSV
    import preview — returns matched items and any codes that don't
    exist, so the UI can flag them before submitting."""
    import json as _json

    _require_admin("stock")
    if isinstance(item_codes, str):
        item_codes = _json.loads(item_codes)
    codes = list(dict.fromkeys(c.strip() for c in item_codes if c and c.strip()))
    if not codes:
        return {"items": [], "not_found": []}

    found = frappe.get_all(
        "Item",
        filters={"item_code": ("in", codes)},
        fields=["item_code", "item_name", "stock_uom"],
    )
    found_codes = {row["item_code"] for row in found}
    return {
        "items": found,
        "not_found": [c for c in codes if c not in found_codes],
    }


@frappe.whitelist()
def admin_create_stock_entry(entry):
    """A manual stock adjustment — Material Receipt (add stock, e.g. a
    new print run arriving) or Material Issue (remove stock, e.g.
    damaged copies) against the shop's single default warehouse.
    Takes one or many item rows in a single Stock Entry, so a bulk
    add/CSV import posts everything as one document."""
    import json as _json

    _require_admin("stock")
    if isinstance(entry, str):
        entry = _json.loads(entry)

    entry_type = entry.get("stock_entry_type")
    if entry_type not in ("Material Receipt", "Material Issue"):
        frappe.throw(_("Choose Material Receipt or Material Issue"))
    items = entry.get("items") or []
    if not items:
        frappe.throw(_("Add at least one item"))
    if len(items) > MAX_BULK_STOCK_ROWS:
        frappe.throw(
            _("A single stock entry supports at most {0} rows").format(
                MAX_BULK_STOCK_ROWS
            )
        )

    # validate every row up front — one clear message instead of a raw
    # insert failure partway through a large batch
    codes = [(row.get("item_code") or "").strip() for row in items]
    if any(not c for c in codes):
        frappe.throw(_("Every row needs a book selected"))
    bad_qty = [c for c, row in zip(codes, items) if not row.get("qty") or float(row["qty"]) <= 0]
    if bad_qty:
        frappe.throw(
            _("Enter a positive quantity for: {0}").format(", ".join(bad_qty[:10]))
        )
    existing = set(
        frappe.get_all("Item", filters={"item_code": ("in", codes)}, pluck="item_code")
    )
    missing = [c for c in dict.fromkeys(codes) if c not in existing]
    if missing:
        frappe.throw(
            _("Unknown item code(s): {0}").format(", ".join(missing[:10]))
        )

    company = _webstore(
        "company",
        frappe.db.get_single_value("Webshop Settings", "company")
        or frappe.defaults.get_global_default("company"),
    )
    warehouse = frappe.db.get_single_value("Stock Settings", "default_warehouse")
    if not warehouse:
        frappe.throw(_("Set a default warehouse in Stock Settings first"))
    warehouse_field = "t_warehouse" if entry_type == "Material Receipt" else "s_warehouse"
    allow_zero_valuation = frappe.utils.cint(entry.get("allow_zero_valuation_rate"))

    entry_items = []
    for row in items:
        entry_row = {
            "item_code": row["item_code"],
            "qty": row["qty"],
            warehouse_field: warehouse,
        }
        if row.get("rate"):
            entry_row["basic_rate"] = row["rate"]
        elif allow_zero_valuation:
            # no rate given and no purchase/valuation history for this
            # item yet — without this, ERPNext throws "Valuation Rate
            # ... is required" instead of posting the entry
            entry_row["allow_zero_valuation_rate"] = 1
        entry_items.append(entry_row)

    doc = frappe.get_doc(
        {
            "doctype": "Stock Entry",
            "stock_entry_type": entry_type,
            "company": company,
            "items": entry_items,
        }
    )
    doc.flags.ignore_permissions = True
    doc.insert(ignore_permissions=True)
    doc.submit()
    frappe.db.commit()
    return {"stock_entry": doc.name, "item_count": len(entry_items)}


@frappe.whitelist()
def admin_list_modes_of_payment():
    _require_admin("sales")
    return frappe.get_all("Mode of Payment", fields=["name"], order_by="name asc")


@frappe.whitelist()
def admin_list_payment_entries(start=0, page_length=20):
    from frappe.utils import fmt_money

    _require_admin("sales")
    start = int(start)
    page_length = min(int(page_length), 100)
    total_count = frappe.db.count("Payment Entry", {"docstatus": 1})
    rows = frappe.get_all(
        "Payment Entry",
        filters={"docstatus": 1},
        fields=[
            "name",
            "posting_date",
            "party",
            "payment_type",
            "mode_of_payment",
            "paid_amount",
            "reference_no",
        ],
        order_by="posting_date desc, creation desc",
        start=start,
        page_length=page_length,
    )
    return {
        "total_count": total_count,
        "entries": [
            {
                "name": r.name,
                "date": str(r.posting_date),
                "party": r.party,
                "payment_type": r.payment_type,
                "mode_of_payment": r.mode_of_payment,
                "formatted_amount": fmt_money(r.paid_amount, currency="INR"),
                "reference_no": r.reference_no,
            }
            for r in rows
        ],
    }


@frappe.whitelist()
def admin_create_payment_entry(payment):
    """A standalone customer receipt not tied to one Sales Order — e.g.
    an advance or a payment collected outside the storefront checkout."""
    import json as _json

    from frappe.utils import flt, nowdate
    from erpnext.accounts.party import get_party_account
    from erpnext.accounts.doctype.sales_invoice.sales_invoice import (
        get_bank_cash_account,
    )

    _require_admin("sales")
    if isinstance(payment, str):
        payment = _json.loads(payment)

    customer = payment.get("customer")
    amount = flt(payment.get("amount"))
    mode_of_payment = payment.get("mode_of_payment")
    if not customer or amount <= 0:
        frappe.throw(_("Customer and a positive amount are required"))
    if not mode_of_payment:
        frappe.throw(_("Mode of payment is required"))

    company = _webstore(
        "company",
        frappe.db.get_single_value("Webshop Settings", "company")
        or frappe.defaults.get_global_default("company"),
    )
    paid_from = get_party_account("Customer", customer, company)
    paid_to = get_bank_cash_account(mode_of_payment, company).get("account")
    if not paid_to:
        frappe.throw(
            _("No default account configured for {0} — set one on the Mode of Payment first").format(
                mode_of_payment
            )
        )

    doc = frappe.get_doc(
        {
            "doctype": "Payment Entry",
            "payment_type": "Receive",
            "party_type": "Customer",
            "party": customer,
            "company": company,
            "paid_from": paid_from,
            "paid_to": paid_to,
            "paid_amount": amount,
            "received_amount": amount,
            "mode_of_payment": mode_of_payment,
            "reference_no": payment.get("reference_no") or "Manual entry",
            "reference_date": nowdate(),
        }
    )
    doc.flags.ignore_permissions = True
    doc.insert(ignore_permissions=True)
    doc.submit()
    frappe.db.commit()
    return {"payment_entry": doc.name}


@frappe.whitelist()
def admin_profit_and_loss_summary(from_date=None, to_date=None):
    """Headline P&L figures for the Admin Panel — reuses ERPNext's own
    Profit and Loss Statement report rather than recomputing account
    balances, so the numbers always match what Desk shows."""
    from frappe.utils import add_months, flt, fmt_money, nowdate

    _require_admin("sales")
    company = _webstore(
        "company",
        frappe.db.get_single_value("Webshop Settings", "company")
        or frappe.defaults.get_global_default("company"),
    )
    from_date = from_date or add_months(nowdate(), -1)
    to_date = to_date or nowdate()

    from frappe.desk.query_report import run

    # the report doctype has its own role check (Accounts Manager/User)
    # independent of _require_desk_access() above — any staff allowed
    # into the Admin Panel can see this summary, so read it as Administrator
    session_user = frappe.session.user
    try:
        frappe.set_user("Administrator")
        # ignore_prepared_report: Frappe auto-queues "slow" reports in the
        # background and returns an empty placeholder — this 30-day P&L is
        # small, so always run it inline for a real answer.
        result = run(
            report_name="Profit and Loss Statement",
            filters={
                "company": company,
                "period_start_date": from_date,
                "period_end_date": to_date,
                "periodicity": "Yearly",
                "filter_based_on": "Date Range",
            },
            ignore_prepared_report=True,
        )
    finally:
        frappe.set_user(session_user)
    summary = result.get("report_summary") or []
    return {
        "from_date": str(from_date),
        "to_date": str(to_date),
        "summary": [
            {
                "label": s.get("label"),
                "value": flt(s.get("value")),
                "formatted": fmt_money(s.get("value") or 0, currency="INR"),
            }
            for s in summary
        ],
    }


@frappe.whitelist()
def admin_gst_summary(from_date=None, to_date=None):
    """GST collected in a period, aggregated straight from submitted
    Sales Orders' own already-computed tax rows (not recomputed) — a
    quick reference figure, not a GSTR-1 filing. File the real return
    from Desk/the GST portal."""
    from frappe.utils import add_months, flt, fmt_money, nowdate

    _require_admin("sales")
    from_date = from_date or add_months(nowdate(), -1)
    to_date = to_date or nowdate()

    rows = frappe.db.sql(
        """
        select t.gst_tax_type, sum(t.tax_amount)
        from `tabSales Taxes and Charges` t
        join `tabSales Order` so on so.name = t.parent
        where so.docstatus = 1
            and so.transaction_date between %(from_date)s and %(to_date)s
            and t.gst_tax_type in ('cgst', 'sgst', 'igst', 'cess')
        group by t.gst_tax_type
        """,
        {"from_date": from_date, "to_date": to_date},
    )
    by_type = {t: flt(amount) for t, amount in rows}
    total = sum(by_type.values())
    return {
        "from_date": str(from_date),
        "to_date": str(to_date),
        "cgst": by_type.get("cgst", 0),
        "sgst": by_type.get("sgst", 0),
        "igst": by_type.get("igst", 0),
        "cess": by_type.get("cess", 0),
        "total": total,
        "formatted_total": fmt_money(total, currency="INR"),
    }


def _send_group_mail(email, group, template):
    """Send an Email Group mail (welcome / welcome-back) with Frappe's
    signed unsubscribe link, immediately. A mail hiccup must never
    fail the signup itself."""
    if not template:
        return
    try:
        tmpl = frappe.get_doc("Email Template", template)
        frappe.sendmail(
            recipients=email,
            subject=tmpl.subject,
            content=frappe.render_template(
                tmpl.response_, {"email": email, "email_group": group}
            ),
            reference_doctype="Email Group",
            reference_name=group,
            add_unsubscribe_link=1,
            unsubscribe_method="/unsubscribe",
            unsubscribe_params={"email_group": group},
            now=True,
        )
    except Exception:
        frappe.log_error(
            frappe.get_traceback(), "webstore: newsletter group mail failed"
        )


@frappe.whitelist(allow_guest=True)
def subscribe(email):
    """Footer newsletter signup — stores the address in the 'Website'
    Email Group (shown when Website Settings hide_footer_signup is off)."""
    from frappe.utils import validate_email_address

    validate_email_address(email, throw=True)
    if frappe.db.get_creation_count("Email Group Member", 60) > 300:
        frappe.throw(_("Too many signups right now, please try again later"))

    group = "Website"
    if not frappe.db.exists("Email Group", group):
        # welcome_email_template is set EXPLICITLY: Frappe auto-fills
        # blank fields from global defaults, and System Settings syncs
        # its own welcome_email_template (the account-registration
        # template) there — same fieldname, wrong email for subscribers
        frappe.get_doc(
            {
                "doctype": "Email Group",
                "title": group,
                "welcome_email_template": (
                    NEWSLETTER_EMAIL_TEMPLATE_NAME
                    if frappe.db.exists(
                        "Email Template", NEWSLETTER_EMAIL_TEMPLATE_NAME
                    )
                    else None
                ),
            }
        ).insert(ignore_permissions=True)
    existing = frappe.db.get_value(
        "Email Group Member",
        {"email": email, "email_group": group},
        ["name", "unsubscribed"],
        as_dict=True,
    )
    if existing and not existing.unsubscribed:
        return _("You are already subscribed")
    if existing:
        # unsubscribed earlier — subscribing again re-activates them,
        # with a welcome-back mail (falls back to the welcome template)
        frappe.db.set_value(
            "Email Group Member", existing.name, "unsubscribed", 0
        )
        _send_group_mail(
            email,
            group,
            frappe.db.get_value(
                "Email Group", group, "custom_welcome_back_template"
            )
            or frappe.db.get_value(
                "Email Group", group, "welcome_email_template"
            ),
        )
        frappe.db.commit()
        return _("Subscribed — welcome back!")
    frappe.get_doc(
        {
            "doctype": "Email Group Member",
            "email": email,
            "email_group": group,
            "unsubscribed": 0,
        }
    ).insert(ignore_permissions=True)

    # branded welcome mail (Email Group → Welcome Email Template)
    _send_group_mail(
        email,
        group,
        frappe.db.get_value("Email Group", group, "welcome_email_template"),
    )

    frappe.db.commit()
    return _("Subscribed — thank you!")


@frappe.whitelist(allow_guest=True)
def sign_up(email, full_name, mobile_no=None, redirect_to=None):
    """Frappe's standard sign-up flow plus a mobile number.

    Mirrors frappe.core.doctype.user.user.sign_up (same return codes,
    same disable_signup enforcement) so the SPA can collect a phone
    number during registration.
    """
    from frappe.website.utils import is_signup_disabled

    if is_signup_disabled():
        frappe.throw(_("Sign Up is disabled"), _("Not Allowed"))

    user = frappe.db.get("User", {"email": email})
    if user:
        if user.enabled:
            return 0, _("Already Registered")
        return 0, _("Registered but disabled")

    if frappe.db.get_creation_count("User", 60) > 300:
        frappe.throw(
            _("Too many users signed up recently, please try again later")
        )

    user = frappe.get_doc(
        {
            "doctype": "User",
            "email": email,
            "first_name": escape_html(full_name),
            "mobile_no": mobile_no,
            "enabled": 1,
            "new_password": random_string(10),
            "user_type": "Website User",
            # auto-assigned; the user can change it later in My Account
            "username": _unique_username_for(email),
        }
    )
    user.flags.ignore_permissions = True
    user.flags.ignore_password_policy = True
    user.insert()

    # default signup role, same as frappe's own sign_up
    default_role = frappe.db.get_single_value("Portal Settings", "default_role")
    if default_role:
        user.add_roles(default_role)

    if redirect_to:
        frappe.cache.hset("redirect_after_login", user.name, redirect_to)

    if user.flags.email_sent:
        return 1, _("Please check your email for verification")
    return 2, _("Please ask your administrator to verify your sign-up")


# ------------------------------------------------------------------ #
# Public newsletter archive (branded /gbs pages)                     #
# ------------------------------------------------------------------ #


@frappe.whitelist(allow_guest=True)
def get_newsletters():
    """Published newsletters for the public archive page."""
    rows = frappe.get_all(
        "Newsletter",
        filters={"published": 1},
        fields=["name", "subject", "email_sent_at", "creation"],
        order_by="creation desc",
        limit_page_length=100,
    )
    return [
        {
            "name": r["name"],
            "subject": r["subject"],
            "date": str(r["email_sent_at"] or r["creation"]),
        }
        for r in rows
    ]


@frappe.whitelist(allow_guest=True)
def get_newsletter(name):
    """One published newsletter, rendered for the branded web page."""
    if not frappe.db.exists("Newsletter", name):
        frappe.throw(_("Newsletter not found"), frappe.DoesNotExistError)
    doc = frappe.get_doc("Newsletter", name)
    if not doc.published:
        frappe.throw(_("Newsletter not found"), frappe.DoesNotExistError)
    return {
        "name": doc.name,
        "subject": doc.subject,
        "date": str(doc.email_sent_at or doc.creation),
        "message": doc.get_message(medium="website"),
    }


# ------------------------------------------------------------------ #
# Public blog (branded /gbs pages)                                   #
# ------------------------------------------------------------------ #


def _blog_post_html(doc):
    if doc.content_type == "Markdown":
        return frappe.utils.md_to_html(doc.content_md or "")
    if doc.content_type == "HTML":
        return doc.content_html or ""
    return doc.content or ""


@frappe.whitelist(allow_guest=True)
def get_blog_posts(category=None, start=0, page_length=12):
    """Published blog posts + categories for the public blog page."""
    filters = {"published": 1}
    if category:
        filters["blog_category"] = category
    posts = frappe.get_all(
        "Blog Post",
        filters=filters,
        fields=[
            "name",
            "title",
            "blog_intro",
            "blogger",
            "blog_category",
            "published_on",
            "read_time",
            "featured",
            "meta_image",
        ],
        order_by="featured desc, published_on desc, creation desc",
        limit_start=int(start),
        limit_page_length=int(page_length),
    )
    bloggers = {
        b["name"]: b["full_name"]
        for b in frappe.get_all("Blogger", fields=["name", "full_name"])
    }
    categories = {
        c["name"]: c["title"]
        for c in frappe.get_all("Blog Category", fields=["name", "title"])
    }
    for p in posts:
        p["blogger_name"] = bloggers.get(p["blogger"], p["blogger"])
        p["category_title"] = categories.get(
            p["blog_category"], p["blog_category"]
        )
        p["published_on"] = str(p["published_on"] or "")
    used = frappe.get_all(
        "Blog Post",
        filters={"published": 1},
        pluck="blog_category",
        distinct=True,
    )
    return {
        "total_count": frappe.db.count("Blog Post", filters),
        "posts": posts,
        "categories": [
            {"name": c, "title": categories.get(c, c)} for c in used if c
        ],
    }


@frappe.whitelist(allow_guest=True)
def get_blog_post(name):
    """One published blog post, rendered for the branded page."""
    if not frappe.db.exists("Blog Post", name):
        frappe.throw(_("Post not found"), frappe.DoesNotExistError)
    doc = frappe.get_doc("Blog Post", name)
    if not doc.published:
        frappe.throw(_("Post not found"), frappe.DoesNotExistError)
    blogger = None
    if doc.blogger and frappe.db.exists("Blogger", doc.blogger):
        b = frappe.get_doc("Blogger", doc.blogger)
        blogger = {
            "name": b.name,
            "full_name": b.full_name,
            "avatar": b.avatar,
            "bio": b.bio,
        }
    return {
        "name": doc.name,
        "title": doc.title,
        "blog_intro": doc.blog_intro,
        "content": _blog_post_html(doc),
        "blogger": blogger,
        "category": doc.blog_category,
        "category_title": frappe.db.get_value(
            "Blog Category", doc.blog_category, "title"
        )
        or doc.blog_category,
        "published_on": str(doc.published_on or ""),
        "read_time": doc.read_time,
        "meta_title": doc.meta_title,
        "meta_description": doc.meta_description,
        "meta_image": doc.meta_image,
    }


@frappe.whitelist(allow_guest=True)
def get_branded_web_page(name):
    """One Web Page marked "GBS Branded Page", rendered for the SPA.

    Only pages the site manager opted into (custom_gbs_branded) are
    ever reachable here — everything else keeps rendering through
    Frappe's own Web Page template, untouched."""
    if not frappe.db.exists("Web Page", name):
        frappe.throw(_("Page not found"), frappe.DoesNotExistError)
    doc = frappe.get_doc("Web Page", name)
    if not doc.published or not doc.custom_gbs_branded:
        frappe.throw(_("Page not found"), frappe.DoesNotExistError)

    if doc.content_type == "Markdown":
        content = frappe.utils.md_to_html(doc.main_section_md or "")
    elif doc.content_type == "HTML":
        content = doc.main_section_html or ""
    else:
        content = doc.main_section or ""

    return {
        "name": doc.name,
        "title": doc.title,
        "content": content,
        "meta_title": doc.meta_title,
        "meta_description": doc.meta_description,
        "meta_image": doc.meta_image,
    }


# ------------------------------------------------------------------ #
# Admin Panel: Settings                                              #
# ------------------------------------------------------------------ #

# Every editable scalar field on core Webshop Settings — the two
# filter-config tables (filter_fields/filter_attributes) and the
# Redisearch-only fields are left to Desk: this catalog has no
# variants/attributes to filter by, and Redisearch needs a separate
# Redis Stack module, so there's nothing to configure yet either way.
WEBSHOP_SETTINGS_FIELDS = [
    "products_per_page",
    "hide_variants",
    "enable_field_filters",
    "enable_attribute_filters",
    "enabled",
    "show_attachments",
    "show_price",
    "show_stock_availability",
    "enable_variants",
    "show_contact_us_button",
    "show_quantity_in_website",
    "show_apply_coupon_code_in_website",
    "allow_items_not_in_stock",
    "company",
    "price_list",
    "default_customer_group",
    "quotation_series",
    "enable_checkout",
    "payment_success_url",
    "save_quotations_as_draft",
    "payment_gateway_account",
    "slideshow",
    "enable_wishlist",
    "enable_reviews",
    "enable_recommendations",
    "show_price_in_quotation",
    "is_redisearch_enabled",
    "hide_price_for_guest",
    "redirect_on_action",
    "login_required_to_view_products",
    "allow_non_website_items_in_cart_quotation",
]

# Website Settings' "Adi Settings" tab (ADI_SETTINGS_FIELDS) plus the
# two branding fields added alongside it in setup_website_defaults()
ADI_SETTINGS_SCALAR_FIELDS = [
    "default_website_theme",
    "homepage_design",
    "homepage_title",
    "homepage_tagline",
    "homepage_cta_label",
    "homepage_cta_url",
    "navbar_style",
    "navbar_color",
    "navbar_gradient_from",
    "navbar_gradient_to",
    "navbar_text",
    "navbar_dark_bg",
    "contact_email",
    "footer_contact_text",
    "footer_dark_bg",
    "footer_color",
    "brand_primary_color",
    "brand_secondary_color",
    "require_terms",
    "terms_content",
    "hide_footer_app_name",
    "navbar_logo",
]

ADIWEBSTORE_SETTINGS_FIELDS = [
    "price_list",
    "products_per_page",
    "homepage_slideshow",
    "slideshow_style",
    "homepage_category_limit",
    "homepage_new_arrivals_limit",
    "enable_deal_floating_widget",
    "deal_widget_position",
    "show_deal_pill",
    "show_wishlist_pill",
    "show_cart_pill",
    "show_custom_pill",
    "custom_pill_icon",
    "custom_pill_label",
    "custom_pill_url",
    "show_cart_icon",
    "show_language_switcher",
    "default_language",
    "ask_mobile_number",
    "ask_mobile_interval",
    "company",
    "default_customer_group",
    "delivery_days",
    "checkout_note",
    "shipping_rule",
    "gst_included_in_price",
    "hero_photo",
    "hero_full_width",
    "hero_title",
    "hero_tagline",
    "hero_primary_label",
    "hero_primary_url",
    "hero_secondary_label",
    "hero_secondary_url",
    "hero_keep_aspect",
    "razorpay_key_id",
    "razorpay_key_secret",
    "cod_max_amount",
    "seo_title",
    "seo_description",
    "seo_keywords",
    "seo_og_image",
]

ADIWEBSTORE_PAYMENT_METHOD_FIELDS = [
    "enabled",
    "title",
    "payment_type",
    "offer_tag",
    "icon",
    "qr_image",
    "upi_id",
    "instructions",
]

ADIWEBSTORE_COD_CHARGE_FIELDS = [
    "account_head",
    "charge_name",
    "charge_amount",
    "max_amount",
]

ADIWEBSTORE_SOCIAL_LINK_FIELDS = [
    "platform",
    "url",
    "custom_icon",
]


@frappe.whitelist()
def admin_get_webshop_settings():
    _require_admin("settings")
    doc = frappe.get_cached_doc("Webshop Settings")
    return {f: doc.get(f) for f in WEBSHOP_SETTINGS_FIELDS}


@frappe.whitelist()
def admin_save_webshop_settings(values):
    """Full-form save for Webshop Settings — every field the admin
    panel's Webshop Settings tab exposes."""
    import json as _json

    _require_admin("settings")
    if isinstance(values, str):
        values = _json.loads(values)
    doc = frappe.get_doc("Webshop Settings")
    for f in WEBSHOP_SETTINGS_FIELDS:
        if f in values:
            doc.set(f, values[f])
    doc.save(ignore_permissions=True)
    frappe.db.commit()
    frappe.clear_cache()
    return {f: doc.get(f) for f in WEBSHOP_SETTINGS_FIELDS}


@frappe.whitelist()
def admin_get_adi_settings():
    _require_admin("settings")
    doc = frappe.get_cached_doc("Website Settings")
    return {f: doc.get(f) for f in ADI_SETTINGS_SCALAR_FIELDS}


@frappe.whitelist()
def admin_save_adi_settings(values):
    """Full-form save for Website Settings' "Adi Settings" tab (plus
    the two extra branding fields added alongside it)."""
    import json as _json

    _require_admin("settings")
    if isinstance(values, str):
        values = _json.loads(values)
    doc = frappe.get_doc("Website Settings")
    for f in ADI_SETTINGS_SCALAR_FIELDS:
        if f in values:
            doc.set(f, values[f])
    doc.save(ignore_permissions=True)
    frappe.db.commit()
    frappe.clear_cache()
    return {f: doc.get(f) for f in ADI_SETTINGS_SCALAR_FIELDS}


@frappe.whitelist()
def admin_get_adiwebstore_settings():
    _require_admin("settings")
    doc = frappe.get_cached_doc("AdiWebstore Settings")
    out = {f: doc.get(f) for f in ADIWEBSTORE_SETTINGS_FIELDS}
    out["payment_methods"] = [
        {f: row.get(f) for f in ADIWEBSTORE_PAYMENT_METHOD_FIELDS}
        for row in doc.payment_methods
    ]
    out["cod_charges"] = [
        {f: row.get(f) for f in ADIWEBSTORE_COD_CHARGE_FIELDS}
        for row in doc.cod_charges
    ]
    out["social_links"] = [
        {f: row.get(f) for f in ADIWEBSTORE_SOCIAL_LINK_FIELDS}
        for row in doc.social_links
    ]
    return out


@frappe.whitelist()
def admin_save_adiwebstore_settings(values):
    """Full-form save for AdiWebstore Settings, including the
    payment_methods and cod_charges child tables (each row replaced
    wholesale from the submitted list — simplest correct semantics for
    a small admin-edited table)."""
    import json as _json

    _require_admin("settings")
    if isinstance(values, str):
        values = _json.loads(values)
    doc = frappe.get_doc("AdiWebstore Settings")
    for f in ADIWEBSTORE_SETTINGS_FIELDS:
        if f in values:
            doc.set(f, values[f])
    if "payment_methods" in values:
        doc.set("payment_methods", [])
        for row in values["payment_methods"] or []:
            doc.append(
                "payment_methods",
                {f: row.get(f) for f in ADIWEBSTORE_PAYMENT_METHOD_FIELDS},
            )
    if "cod_charges" in values:
        doc.set("cod_charges", [])
        for row in values["cod_charges"] or []:
            doc.append(
                "cod_charges",
                {f: row.get(f) for f in ADIWEBSTORE_COD_CHARGE_FIELDS},
            )
    if "social_links" in values:
        doc.set("social_links", [])
        for row in values["social_links"] or []:
            doc.append(
                "social_links",
                {f: row.get(f) for f in ADIWEBSTORE_SOCIAL_LINK_FIELDS},
            )
    doc.save(ignore_permissions=True)
    frappe.db.commit()
    frappe.clear_cache()
    return admin_get_adiwebstore_settings()


# ------------------------------------------------------------------ #
# Admin Panel: Blog                                                  #
# ------------------------------------------------------------------ #


@frappe.whitelist()
def admin_blog_overview():
    """Posts, categories and bloggers for the admin Blog page."""
    _require_admin("blog")
    posts = frappe.get_all(
        "Blog Post",
        fields=[
            "name",
            "title",
            "blog_category",
            "blogger",
            "published",
            "featured",
            "published_on",
            "route",
            "modified",
        ],
        order_by="modified desc",
        limit_page_length=100,
    )
    for p in posts:
        p["published_on"] = str(p["published_on"] or "")
        p["web_url"] = (
            frappe.utils.get_url("/" + p["route"])
            if p["published"] and p["route"]
            else None
        )
    return {
        "posts": posts,
        "categories": frappe.get_all(
            "Blog Category", fields=["name", "title"], order_by="title"
        ),
        "bloggers": frappe.get_all(
            "Blogger",
            fields=[
                "name",
                "short_name",
                "full_name",
                "disabled",
                "user",
                "bio",
                "avatar",
            ],
            order_by="full_name",
        ),
        # linkable user accounts for the blogger form (same as Desk)
        "users": frappe.get_all(
            "User",
            filters={"enabled": 1, "name": ("not in", ("Guest",))},
            fields=["name", "full_name"],
            order_by="full_name",
            limit_page_length=200,
        ),
    }


@frappe.whitelist()
def admin_get_blog_post(name):
    """A post's fields for the admin edit form."""
    _require_admin("blog")
    doc = frappe.get_doc("Blog Post", name)
    return {
        "name": doc.name,
        "title": doc.title,
        "blog_category": doc.blog_category,
        "blogger": doc.blogger,
        "blog_intro": doc.blog_intro,
        "content": doc.content_md
        if doc.content_type == "Markdown"
        else (doc.content_html or doc.content or ""),
        "published": doc.published,
        "featured": doc.featured,
        "published_on": str(doc.published_on or ""),
        "meta_title": doc.meta_title,
        "meta_description": doc.meta_description,
        # not present on older Frappe versions
        "hide_cta": doc.get("hide_cta"),
        "enable_email_notification": doc.get("enable_email_notification"),
        "disable_comments": doc.get("disable_comments"),
        "disable_likes": doc.get("disable_likes"),
        "meta_image": doc.meta_image,
    }


@frappe.whitelist()
def admin_save_blog_post(
    title,
    content,
    blog_category,
    blogger,
    name=None,
    blog_intro=None,
    published=0,
    featured=0,
    meta_title=None,
    meta_description=None,
    hide_cta=0,
    enable_email_notification=0,
    disable_comments=0,
    disable_likes=0,
    meta_image=None,
):
    """Create or update a blog post (markdown body)."""
    _require_admin("blog")
    cint = frappe.utils.cint
    if name:
        doc = frappe.get_doc("Blog Post", name)
    else:
        doc = frappe.new_doc("Blog Post")

    doc.title = title
    doc.blog_category = blog_category
    doc.blogger = blogger
    doc.blog_intro = blog_intro
    doc.content_type = "Markdown"
    doc.content_md = content
    doc.published = cint(published)
    doc.featured = cint(featured)
    doc.hide_cta = cint(hide_cta)
    doc.enable_email_notification = cint(enable_email_notification)
    doc.disable_comments = cint(disable_comments)
    doc.disable_likes = cint(disable_likes)
    doc.meta_title = (meta_title or "")[:60] or None
    doc.meta_description = meta_description
    if meta_image is not None:
        doc.meta_image = meta_image or None
    if doc.published and not doc.published_on:
        doc.published_on = frappe.utils.nowdate()
    doc.save(ignore_permissions=True)
    frappe.db.commit()
    return {"name": doc.name}


@frappe.whitelist()
def admin_delete_blog_post(name):
    _require_admin("blog")
    frappe.delete_doc("Blog Post", name, force=True, ignore_permissions=True)
    frappe.db.commit()
    return {"ok": True}


@frappe.whitelist()
def admin_upload_image(filename, content):
    """Upload a public image for blog thumbnails / blogger avatars.
    `content` is base64 without the data: prefix."""
    import base64

    _require_admin("blog")
    ext = (filename or "").rsplit(".", 1)[-1].lower()
    if ext not in PROFILE_IMAGE_EXTENSIONS:
        frappe.throw(_("Please choose a JPG, PNG, WEBP or GIF image"))
    try:
        raw = base64.b64decode(content or "", validate=True)
    except Exception:
        frappe.throw(_("Could not read the image, please try again"))
    if not raw or len(raw) > 5 * 1024 * 1024:
        frappe.throw(_("Image must be smaller than 5 MB"))

    from frappe.utils.file_manager import save_file

    file_doc = save_file(
        f"blog-{frappe.generate_hash(length=8)}.{ext}",
        raw,
        None,
        None,
        is_private=0,
    )
    frappe.db.commit()
    return {"file_url": file_doc.file_url}


@frappe.whitelist()
def admin_save_blogger(
    short_name, full_name, bio=None, user=None, disabled=0, avatar=None
):
    """Create (or update the details of) a blogger, optionally linked
    to a User account — same as the Desk form."""
    _require_admin("blog")
    if user and not frappe.db.exists("User", user):
        frappe.throw(_("Unknown user: {0}").format(user))

    # Blogger.on_update links older posts and adds a User Permission —
    # side effects that run their own permission checks, so elevate
    # for the save (access is already gated above)
    session_user = frappe.session.user
    frappe.set_user("Administrator")
    try:
        if frappe.db.exists("Blogger", short_name):
            doc = frappe.get_doc("Blogger", short_name)
            doc.full_name = full_name
            if bio is not None:
                doc.bio = bio
            if user is not None:
                doc.user = user or None
            if avatar is not None:
                doc.avatar = avatar or None
            doc.disabled = frappe.utils.cint(disabled)
            doc.save(ignore_permissions=True)
        else:
            frappe.get_doc(
                {
                    "doctype": "Blogger",
                    "short_name": short_name,
                    "full_name": full_name,
                    "bio": bio,
                    "user": user or None,
                    "avatar": avatar or None,
                    "disabled": frappe.utils.cint(disabled),
                }
            ).insert(ignore_permissions=True)
        frappe.db.commit()
    finally:
        frappe.set_user(session_user)
    return {"name": short_name}


@frappe.whitelist()
def admin_save_blog_category(title):
    """Create a blog category if it doesn't exist yet."""
    _require_admin("blog")
    existing = frappe.db.get_value("Blog Category", {"title": title}, "name")
    if existing:
        return {"name": existing}
    doc = frappe.get_doc({"doctype": "Blog Category", "title": title, "published": 1})
    doc.insert(ignore_permissions=True)
    frappe.db.commit()
    return {"name": doc.name}


USERS_EMAIL_GROUP = "Registered Users"


def on_user_created(doc, method=None):
    """User.after_insert hook — every new account (website signup,
    Google login, Desk) joins the Registered Users email group, so
    newsletters can target all account holders. Never blocks the
    signup; no welcome mail here (the account email covers that)."""
    try:
        if doc.name in ("Guest", "Administrator") or "@" not in (doc.name or ""):
            return
        if not frappe.db.exists("Email Group", USERS_EMAIL_GROUP):
            # explicit template fields — see admin_save_email_group
            frappe.get_doc(
                {
                    "doctype": "Email Group",
                    "title": USERS_EMAIL_GROUP,
                    "welcome_email_template": None,
                    "confirmation_email_template": None,
                }
            ).insert(ignore_permissions=True)
        if not frappe.db.exists(
            "Email Group Member",
            {"email": doc.name, "email_group": USERS_EMAIL_GROUP},
        ):
            frappe.get_doc(
                {
                    "doctype": "Email Group Member",
                    "email": doc.name,
                    "email_group": USERS_EMAIL_GROUP,
                    "unsubscribed": 0,
                }
            ).insert(ignore_permissions=True)
    except Exception:
        frappe.log_error(
            frappe.get_traceback(), "webstore: user email group signup failed"
        )

    # Google/social signups skip Frappe's welcome mail (no password to
    # set), so they'd get nothing — send them our branded welcome
    # instead. Social accounts are created with a Social Login row.
    try:
        if doc.get("social_logins") and frappe.db.exists(
            "Email Template", SOCIAL_WELCOME_TEMPLATE_NAME
        ):
            from frappe.email.doctype.email_template.email_template import (
                get_email_template,
            )

            rendered = get_email_template(
                SOCIAL_WELCOME_TEMPLATE_NAME,
                {"first_name": doc.first_name or doc.full_name or "there"},
            )
            frappe.sendmail(
                recipients=doc.name,
                subject=rendered.get("subject"),
                content=rendered.get("message"),
                now=True,
            )
    except Exception:
        frappe.log_error(
            frappe.get_traceback(), "webstore: social welcome mail failed"
        )


# ------------------------------------------------------------------ #
# Admin Panel: Deal of the Day                                       #
# ------------------------------------------------------------------ #


@frappe.whitelist()
def admin_list_deals():
    """All Deal of the Day records for the admin table — book name and
    image resolved, plus a computed live/expired/unpublished status so
    the admin can see at a glance why a deal isn't showing."""
    _require_admin("deals")
    rows = frappe.get_all(
        "Deal of the Day",
        fields=[
            "name",
            "item_code",
            "badge_text",
            "flag_icon",
            "end_datetime",
            "is_active",
        ],
        order_by="end_datetime desc",
    )
    codes = list({r["item_code"] for r in rows if r["item_code"]})
    items = {
        it["name"]: it
        for it in frappe.get_all(
            "Item",
            filters={"name": ("in", codes)},
            fields=["name", "item_name", "image"],
        )
    } if codes else {}
    website_items = {
        wi["item_code"]: wi
        for wi in frappe.get_all(
            "Website Item",
            filters={"item_code": ("in", codes)},
            fields=["item_code", "published", "website_image", "thumbnail"],
        )
    } if codes else {}

    now = frappe.utils.now_datetime()
    for r in rows:
        item = items.get(r["item_code"], {})
        wi = website_items.get(r["item_code"], {})
        r["item_name"] = item.get("item_name") or r["item_code"]
        r["image"] = (
            wi.get("website_image") or wi.get("thumbnail") or item.get("image")
        )
        r["item_published"] = bool(wi.get("published"))
        r["end_datetime"] = str(r["end_datetime"])
        expired = frappe.utils.get_datetime(r["end_datetime"]) <= now
        r["is_live"] = bool(
            r["is_active"] and not expired and r["item_published"]
        )
    return rows


@frappe.whitelist()
def admin_get_deal(name):
    _require_admin("deals")
    doc = frappe.get_doc("Deal of the Day", name)
    item_name = (
        frappe.db.get_value("Item", doc.item_code, "item_name")
        if doc.item_code
        else None
    )
    return {
        "name": doc.name,
        "item_code": doc.item_code,
        "item_name": item_name or doc.item_code,
        "badge_text": doc.badge_text,
        "flag_icon": doc.flag_icon,
        "end_datetime": str(doc.end_datetime) if doc.end_datetime else None,
        "is_active": doc.is_active,
    }


@frappe.whitelist()
def admin_save_deal(deal):
    """Create or update a Deal of the Day. The deal only actually shows
    on the homepage once its book is published (see
    get_deals_of_the_day) — saving here never touches that flag."""
    import json as _json

    _require_admin("deals")
    if isinstance(deal, str):
        deal = _json.loads(deal)

    item_code = (deal.get("item_code") or "").strip()
    if not item_code:
        frappe.throw(_("Pick a book for this deal"))
    if not frappe.db.exists("Item", item_code):
        frappe.throw(_("Unknown item code: {0}").format(item_code))
    if not deal.get("end_datetime"):
        frappe.throw(_("Set when this deal ends"))

    name = deal.get("name")
    if name and frappe.db.exists("Deal of the Day", name):
        doc = frappe.get_doc("Deal of the Day", name)
    else:
        doc = frappe.new_doc("Deal of the Day")

    doc.item_code = item_code
    doc.badge_text = (deal.get("badge_text") or "Deal of the Day").strip()
    doc.flag_icon = deal.get("flag_icon") or "Flame"
    doc.end_datetime = deal["end_datetime"]
    doc.is_active = frappe.utils.cint(deal.get("is_active", 1))
    doc.save(ignore_permissions=True)
    frappe.db.commit()
    return {"name": doc.name}


@frappe.whitelist()
def admin_delete_deal(name):
    _require_admin("deals")
    frappe.delete_doc("Deal of the Day", name, force=True, ignore_permissions=True)
    frappe.db.commit()
    return {"ok": True}


@frappe.whitelist(allow_guest=True)
def get_deals_of_the_day():
    """Currently live deals for the homepage "Deal of the Day" section —
    active, not yet expired, AND the underlying book is published on
    the storefront (an admin can stage a deal before the book itself
    goes live, or unpublish a book without remembering to pull its
    deal — either way, it just silently stays hidden here)."""
    now = frappe.utils.now_datetime()
    rows = frappe.get_all(
        "Deal of the Day",
        filters={"is_active": 1, "end_datetime": (">", now)},
        fields=["name", "item_code", "badge_text", "flag_icon", "end_datetime"],
        order_by="end_datetime asc",
    )
    if not rows:
        return []

    codes = [r["item_code"] for r in rows]
    website_items = frappe.get_all(
        "Website Item",
        filters={"item_code": ("in", codes), "published": 1},
        fields=_WEBSITE_ITEM_FIELDS,
    )
    prices = _shop_prices()
    products = {p["item_code"]: p for p in _product_rows(website_items, prices)}

    out = []
    for r in rows:
        product = products.get(r["item_code"])
        if not product:
            continue
        out.append(
            {
                "name": r["name"],
                "badge_text": r["badge_text"] or "Deal of the Day",
                "flag_icon": r["flag_icon"] or "Flame",
                "end_datetime": str(r["end_datetime"]),
                "product": product,
            }
        )
    return out


# ------------------------------------------------------------------ #
# Admin Panel: Contact Queries                                       #
# ------------------------------------------------------------------ #

CONTACT_QUERY_FIELDS = [
    "name",
    "sender_name",
    "sender_email",
    "sender_phone",
    "query_type",
    "subject",
    "status",
    "lead",
    "replied_by",
    "last_replied_on",
    "creation",
]


@frappe.whitelist()
def admin_list_contact_queries():
    """Every query from the /contact page, newest first."""
    _require_admin("contact")
    rows = frappe.get_all(
        "Contact Query",
        fields=CONTACT_QUERY_FIELDS,
        order_by="creation desc",
        limit_page_length=200,
    )
    for r in rows:
        r["creation"] = str(r["creation"])
        r["last_replied_on"] = (
            str(r["last_replied_on"]) if r["last_replied_on"] else None
        )
    return rows


@frappe.whitelist()
def admin_get_contact_query(name):
    """A query's full detail plus every email sent about it (forward
    to us, auto-reply, and any later admin replies) — same thread a
    Frappe Desk user would see on the document, in the order sent."""
    _require_admin("contact")
    doc = frappe.get_doc("Contact Query", name)
    thread = frappe.get_all(
        "Communication",
        filters={
            "reference_doctype": "Contact Query",
            "reference_name": name,
            "sent_or_received": "Sent",
        },
        fields=["name", "sender", "recipients", "subject", "content", "creation"],
        order_by="creation asc",
    )
    for t in thread:
        t["creation"] = str(t["creation"])
    return {
        "name": doc.name,
        "sender_name": doc.sender_name,
        "sender_email": doc.sender_email,
        "sender_phone": doc.sender_phone,
        "query_type": doc.query_type,
        "subject": doc.subject,
        "message": doc.message,
        "status": doc.status,
        "lead": doc.lead,
        "replied_by": doc.replied_by,
        "last_replied_on": str(doc.last_replied_on) if doc.last_replied_on else None,
        "creation": str(doc.creation),
        "thread": thread,
    }


@frappe.whitelist()
def admin_reply_contact_query(name, message):
    """Send a reply straight to the visitor's inbox — threaded onto
    this Contact Query (reference_doctype/reference_name), the same
    way the original forward + auto-reply already are, so the whole
    conversation shows up together."""
    _require_admin("contact")
    doc = frappe.get_doc("Contact Query", name)
    body = escape_html(message)
    subject = doc.subject or _("Your query")
    if not subject.lower().startswith("re:"):
        subject = f"Re: {subject}"

    content = f"<div style='white-space: pre-wrap'>{body}</div>"
    frappe.sendmail(
        recipients=doc.sender_email,
        content=content,
        subject=subject,
        reference_doctype="Contact Query",
        reference_name=doc.name,
        now=True,
    )
    _log_contact_reply(doc.name, doc.sender_email, subject, content)

    doc.status = "Replied"
    doc.replied_by = frappe.session.user
    doc.last_replied_on = frappe.utils.now_datetime()
    doc.save(ignore_permissions=True)
    frappe.db.commit()
    return admin_get_contact_query(name)


@frappe.whitelist()
def admin_set_contact_query_status(name, status):
    _require_admin("contact")
    if status not in ("Open", "Replied", "Closed"):
        frappe.throw(_("Invalid status"))
    frappe.db.set_value("Contact Query", name, "status", status)
    frappe.db.commit()
    return {"ok": True}


@frappe.whitelist()
def admin_delete_contact_query(name):
    _require_admin("contact")
    frappe.delete_doc("Contact Query", name, force=True, ignore_permissions=True)
    frappe.db.commit()
    return {"ok": True}


# ------------------------------------------------------------------ #
# Public unsubscribe (branded /gbs page)                             #
# ------------------------------------------------------------------ #


def _signed_params_valid(params):
    """Check the `&_signature=` HMAC on a raw signed query string —
    same scheme as frappe.utils.verified_command, but without the
    web-page response side effects so it's safe inside an API."""
    import hmac as _hmac

    from frappe.utils.verified_command import _sign_message

    sep = "&_signature="
    if not params or sep not in params:
        return False
    body, signature = params.split(sep, 1)
    return _hmac.compare_digest(signature, _sign_message(body))


def _signed_params_email(params):
    from urllib.parse import parse_qs

    body = params.split("&_signature=", 1)[0]
    values = parse_qs(body)
    return (values.get("email") or [""])[0]


@frappe.whitelist(allow_guest=True)
def newsletter_unsubscribe_info(params):
    """The subscriber's active email groups, for the branded
    unsubscribe page. `params` is the raw signed query string from
    the email's unsubscribe link."""
    if not _signed_params_valid(params):
        frappe.throw(_("This link is invalid or expired"))
    email = _signed_params_email(params)
    groups = frappe.get_all(
        "Email Group Member",
        filters={"email": email, "unsubscribed": 0},
        pluck="email_group",
    )
    return {"email": email, "groups": groups}


@frappe.whitelist(allow_guest=True)
def newsletter_unsubscribe(params, groups=None):
    """Unsubscribe the (signature-verified) email from the given
    groups — or from all its groups when none are named."""
    import json

    if not _signed_params_valid(params):
        frappe.throw(_("This link is invalid or expired"))
    email = _signed_params_email(params)

    if isinstance(groups, str):
        groups = json.loads(groups or "[]")
    member_groups = frappe.get_all(
        "Email Group Member",
        filters={"email": email, "unsubscribed": 0},
        pluck="email_group",
    )
    targets = [g for g in (groups or member_groups) if g in member_groups]

    from frappe.email.doctype.newsletter.newsletter import (
        confirmed_unsubscribe,
    )

    for group in targets:
        confirmed_unsubscribe(email, group)
    frappe.db.commit()
    return {"email": email, "unsubscribed_from": targets}


# ------------------------------------------------------------------ #
# Admin Panel: Newsletter                                            #
# ------------------------------------------------------------------ #


@frappe.whitelist()
def admin_newsletter_overview():
    """Newsletters + subscriber counts for the admin Newsletter page."""
    _require_admin("newsletter")

    newsletters = frappe.get_all(
        "Newsletter",
        fields=[
            "name",
            "subject",
            "email_sent",
            "email_sent_at",
            "total_recipients",
            "creation",
        ],
        order_by="creation desc",
        limit_page_length=50,
    )
    # actual delivery counts from the Email Queue (the doc's own flag is
    # optimistic — it flips even when the background send never ran)
    # "send_webview_link" isn't on every Frappe version's Newsletter
    # doctype — querying a column that doesn't exist errors at the SQL
    # level, so it's only included in the fetch when actually present.
    has_webview_link_field = frappe.db.has_column("Newsletter", "send_webview_link")
    extra_fields = ["published", "route"] + (
        ["send_webview_link"] if has_webview_link_field else []
    )
    for row in newsletters:
        counts = dict(
            frappe.db.sql(
                """select status, count(*) from `tabEmail Queue`
                   where reference_doctype='Newsletter' and reference_name=%s
                   group by status""",
                row["name"],
            )
        )
        row["delivered"] = int(counts.get("Sent", 0))
        row["failed"] = int(counts.get("Error", 0))
        row["pending"] = int(counts.get("Not Sent", 0) + counts.get("Sending", 0))
        row["groups"] = frappe.get_all(
            "Newsletter Email Group",
            filters={"parent": row["name"]},
            pluck="email_group",
        )
        extra = frappe.db.get_value(
            "Newsletter", row["name"], extra_fields, as_dict=True
        )
        row["published"] = extra.published
        row["send_webview_link"] = extra.get("send_webview_link", 0)
        row["web_url"] = (
            frappe.utils.get_url("/" + extra.route)
            if extra.published and extra.route
            else None
        )

    groups = []
    for g in frappe.get_all(
        "Email Group",
        fields=[
            "name",
            "title",
            "welcome_email_template",
            "confirmation_email_template",
            "custom_welcome_back_template",
        ],
    ):
        groups.append(
            {
                "name": g["name"],
                "title": g["title"] or g["name"],
                "welcome_email_template": g["welcome_email_template"],
                "confirmation_email_template": g["confirmation_email_template"],
                "welcome_back_template": g["custom_welcome_back_template"],
                "subscribed": frappe.db.count(
                    "Email Group Member",
                    {"email_group": g["name"], "unsubscribed": 0},
                ),
                "unsubscribed": frappe.db.count(
                    "Email Group Member",
                    {"email_group": g["name"], "unsubscribed": 1},
                ),
            }
        )

    return {
        "newsletters": newsletters,
        "groups": groups,
        # prefill for the compose form's sender fields
        "default_sender_email": frappe.db.get_value(
            "Email Account", {"default_outgoing": 1}, "email_id"
        ),
        "default_sender_name": frappe.db.get_single_value(
            "Website Settings", "app_name"
        ),
        # design templates for the compose form's picker
        "email_templates": frappe.get_all(
            "Email Template", pluck="name", order_by="name"
        ),
        "default_email_template": (
            NEWSLETTER_WRAPPER_TEMPLATE_NAME
            if frappe.db.exists(
                "Email Template", NEWSLETTER_WRAPPER_TEMPLATE_NAME
            )
            else None
        ),
    }


@frappe.whitelist()
def admin_newsletter_subscribers(
    group=None, status=None, search=None, start=0, page_length=20
):
    """Subscriber list with subscribe/unsubscribe status."""
    _require_admin("newsletter")
    filters = {}
    if group:
        filters["email_group"] = group
    if status == "subscribed":
        filters["unsubscribed"] = 0
    elif status == "unsubscribed":
        filters["unsubscribed"] = 1
    or_filters = None
    if search:
        filters["email"] = ("like", f"%{search}%")

    members = frappe.get_all(
        "Email Group Member",
        filters=filters,
        or_filters=or_filters,
        fields=["name", "email", "email_group", "unsubscribed", "creation"],
        order_by="creation desc",
        limit_start=int(start),
        limit_page_length=int(page_length),
    )
    total = frappe.db.count("Email Group Member", filters)
    return {"total_count": total, "members": members}


@frappe.whitelist()
def admin_save_email_group(
    title,
    welcome_email_template=None,
    confirmation_email_template=None,
    welcome_back_template=None,
    name=None,
):
    """Create or update an email group. Templates are set explicitly —
    Frappe would otherwise fill welcome_email_template from global
    defaults (the account-registration template)."""
    _require_admin("newsletter")
    for tmpl in (
        welcome_email_template,
        confirmation_email_template,
        welcome_back_template,
    ):
        if tmpl and not frappe.db.exists("Email Template", tmpl):
            frappe.throw(_("Unknown email template: {0}").format(tmpl))

    if name:
        doc = frappe.get_doc("Email Group", name)
        doc.title = title
    else:
        existing = frappe.db.get_value("Email Group", {"title": title}, "name")
        if existing:
            frappe.throw(_("Email group {0} already exists").format(title))
        doc = frappe.new_doc("Email Group")
        doc.title = title
    doc.welcome_email_template = welcome_email_template or None
    doc.confirmation_email_template = confirmation_email_template or None
    doc.custom_welcome_back_template = welcome_back_template or None
    doc.save(ignore_permissions=True)
    frappe.db.commit()
    return {"name": doc.name}


@frappe.whitelist()
def admin_toggle_subscriber(member, unsubscribed):
    """Mark a subscriber as unsubscribed / re-subscribed."""
    _require_admin("newsletter")
    frappe.db.set_value(
        "Email Group Member", member, "unsubscribed", frappe.utils.cint(unsubscribed)
    )
    frappe.db.commit()
    return {"ok": True}


@frappe.whitelist()
def admin_save_newsletter(
    subject,
    message,
    email_groups,
    name=None,
    sender_email=None,
    sender_name=None,
    email_template=None,
    published=None,
    send_webview_link=None,
):
    """Create or update a draft newsletter (plain text / markdown body)."""
    import json

    _require_admin("newsletter")
    if isinstance(email_groups, str):
        email_groups = json.loads(email_groups or "[]")
    if not email_groups:
        frappe.throw(_("Pick at least one email group"))

    if name:
        doc = frappe.get_doc("Newsletter", name)
        if doc.email_sent:
            frappe.throw(_("This newsletter was already sent"))
    else:
        doc = frappe.new_doc("Newsletter")

    doc.subject = subject
    doc.content_type = "Markdown"
    doc.message_md = message
    doc.send_unsubscribe_link = 1
    if send_webview_link is not None:
        doc.send_webview_link = frappe.utils.cint(send_webview_link)
    if published is not None:
        doc.published = frappe.utils.cint(published)
    if doc.get("send_webview_link"):
        # a "view in browser" link needs the public page to exist
        doc.published = 1
    if email_template is not None:
        if email_template and not frappe.db.exists(
            "Email Template", email_template
        ):
            frappe.throw(_("Unknown email template: {0}").format(email_template))
        doc.custom_email_template = email_template or None
    if sender_email:
        frappe.utils.validate_email_address(sender_email, throw=True)
        doc.sender_email = sender_email
    if sender_name is not None:
        doc.sender_name = sender_name
    if not doc.sender_email:
        # sender is mandatory — default to the outgoing email account
        doc.sender_email = frappe.db.get_value(
            "Email Account", {"default_outgoing": 1}, "email_id"
        ) or frappe.db.get_value("User", frappe.session.user, "email")
        doc.sender_name = doc.sender_name or (
            frappe.db.get_single_value("Website Settings", "app_name") or ""
        )
    doc.set("email_group", [])
    for g in email_groups:
        doc.append("email_group", {"email_group": g})
    doc.save(ignore_permissions=True)
    frappe.db.commit()
    return {"name": doc.name}


@frappe.whitelist()
def admin_get_newsletter(name):
    """A draft's fields for the admin compose form (edit mode)."""
    _require_admin("newsletter")
    doc = frappe.get_doc("Newsletter", name)
    return {
        "name": doc.name,
        "subject": doc.subject,
        "message": doc.message_md
        if doc.content_type == "Markdown"
        else (doc.message_html or doc.message or ""),
        "email_groups": [g.email_group for g in doc.email_group],
        "sender_email": doc.sender_email,
        "sender_name": doc.sender_name,
        "email_template": doc.get("custom_email_template"),
        "published": doc.published,
        "send_webview_link": doc.get("send_webview_link"),
        "email_sent": doc.email_sent,
    }


@frappe.whitelist()
def admin_delete_newsletter(name):
    """Delete a newsletter. Sent ones lose their public archive page;
    their Email Queue history rows stay behind untouched."""
    _require_admin("newsletter")
    frappe.delete_doc(
        "Newsletter", name, force=True, ignore_permissions=True
    )
    frappe.db.commit()
    return {"ok": True}


@frappe.whitelist()
def admin_send_newsletter(name, test_email=None):
    """Send a newsletter synchronously, one Email Queue row per
    recipient — bypasses the background bulk job (which can die on some
    hosts) and reports real per-recipient results."""
    _require_admin("newsletter")
    doc = frappe.get_doc("Newsletter", name)

    args = doc.as_dict()
    args["message"] = doc.get_message(medium="email")

    # brand wrapper: render the chosen Email Template with the composed
    # body in {{ message }}; without one, Frappe's plain newsletter shell
    wrapper = doc.get("custom_email_template")
    content = None
    if wrapper and frappe.db.exists("Email Template", wrapper):
        tmpl = frappe.get_doc("Email Template", wrapper)
        content = frappe.render_template(
            tmpl.response_html if tmpl.use_html else tmpl.response,
            {"message": args["message"], "subject": doc.subject},
        )
        if doc.get("send_webview_link") and doc.published and doc.route:
            from urllib.parse import quote

            view_url = frappe.utils.get_url("/" + quote(doc.route))
            content = (
                '<div style="text-align:center;padding:0 0 10px;'
                'font-size:12px;font-family:Arial,Helvetica,sans-serif;">'
                f'<a href="{view_url}" style="color:#b4691e;">'
                "View in browser / ब्राउज़र में देखें</a></div>" + content
            )

    def _send_one(recipient):
        frappe.sendmail(
            subject=doc.subject,
            sender=doc.send_from or None,
            recipients=[recipient],
            template=None if content else "newsletter",
            content=content,
            add_unsubscribe_link=doc.send_unsubscribe_link,
            unsubscribe_method="/unsubscribe",
            unsubscribe_params={"name": doc.name},
            reference_doctype="Newsletter",
            reference_name=doc.name,
            args=None if content else args,
            now=True,
        )

    if test_email:
        _send_one(test_email)
        frappe.db.commit()
        return {"sent": 1, "failed": [], "test": True}

    if doc.email_sent:
        frappe.throw(_("This newsletter was already sent"))

    sent, failed = 0, []
    for recipient in doc.get_pending_recipients():
        try:
            _send_one(recipient)
            sent += 1
        except Exception:
            failed.append(recipient)
            frappe.log_error(
                frappe.get_traceback(), f"newsletter send failed: {recipient}"
            )

    doc.db_set("email_sent", 1)
    doc.db_set("email_sent_at", frappe.utils.now())
    doc.db_set("total_recipients", sent)
    frappe.db.commit()
    return {"sent": sent, "failed": failed, "test": False}


# ------------------------------------------------------------------ #
# Site setup (runs on app install and from `bench add-next-spa`)     #
# ------------------------------------------------------------------ #

ADI_SETTINGS_FIELDS = [
    {
        "fieldname": "adi_settings_tab",
        "fieldtype": "Tab Break",
        "label": "Adi Settings",
    },
    {
        "fieldname": "default_website_theme",
        "fieldtype": "Select",
        "label": "Default Website Theme",
        "options": "Light\nDark",
        "default": "Light",
        "insert_after": "adi_settings_tab",
        "description": "Theme the website opens in. Visitors can still "
        "switch with the sun/moon toggle.",
    },
    {
        "fieldname": "homepage_design",
        "fieldtype": "Select",
        "label": "Homepage Design",
        "options": "classic\nbookstore\necommerce\nportal\npersonal\nerpnext\ncustom",
        "default": "classic",
        "insert_after": "default_website_theme",
        "description": "Design the homepage renders with. Preview them "
        "under /demos on the site. 'bookstore' is the live shop home "
        "with slideshow, categories and latest books.",
    },
    {
        "fieldname": "homepage_content_section",
        "fieldtype": "Section Break",
        "label": "Homepage Content",
        "insert_after": "homepage_design",
    },
    {
        "fieldname": "homepage_title",
        "fieldtype": "Data",
        "label": "Homepage Title",
        "insert_after": "homepage_content_section",
        "description": "Hero heading. Leave blank for the design default.",
    },
    {
        "fieldname": "homepage_tagline",
        "fieldtype": "Small Text",
        "label": "Homepage Tagline",
        "insert_after": "homepage_title",
        "description": "One or two lines under the heading.",
    },
    {
        "fieldname": "homepage_cta_label",
        "fieldtype": "Data",
        "label": "CTA Label",
        "insert_after": "homepage_tagline",
        "description": "Main button text, e.g. Shop now.",
    },
    {
        "fieldname": "homepage_cta_url",
        "fieldtype": "Data",
        "label": "CTA URL",
        "insert_after": "homepage_cta_label",
        "description": "Where the main button goes, e.g. /login or https://...",
    },
    {
        "fieldname": "navbar_footer_section",
        "fieldtype": "Section Break",
        "label": "Navbar & Footer",
        "insert_after": "homepage_cta_url",
    },
    {
        "fieldname": "navbar_style",
        "fieldtype": "Select",
        "label": "Navbar Style",
        "options": "Default\nPlain\nGradient",
        "default": "Default",
        "insert_after": "navbar_footer_section",
        "description": "Default follows the theme. Plain uses Navbar "
        "Color; Gradient blends From/To.",
    },
    {
        "fieldname": "navbar_color",
        "fieldtype": "Color",
        "label": "Navbar Color",
        "insert_after": "navbar_style",
        "depends_on": "eval:doc.navbar_style=='Plain'",
    },
    {
        "fieldname": "navbar_gradient_from",
        "fieldtype": "Color",
        "label": "Navbar Gradient From",
        "insert_after": "navbar_color",
        "depends_on": "eval:doc.navbar_style=='Gradient'",
    },
    {
        "fieldname": "navbar_gradient_to",
        "fieldtype": "Color",
        "label": "Navbar Gradient To",
        "insert_after": "navbar_gradient_from",
        "depends_on": "eval:doc.navbar_style=='Gradient'",
    },
    {
        "fieldname": "navbar_text",
        "fieldtype": "Select",
        "label": "Navbar Text",
        "options": "Light\nDark",
        "default": "Light",
        "insert_after": "navbar_gradient_to",
        "depends_on": "eval:doc.navbar_style!='Default'",
        "description": "Text color on the custom navbar background.",
    },
    {
        "fieldname": "navbar_dark_bg",
        "fieldtype": "Check",
        "label": "Dark Navbar in Light Mode",
        "default": "1",
        "insert_after": "navbar_text",
        # a Select field's JSON default is never written to this
        # Single's row until the admin actually opens the dropdown, so
        # navbar_style reads back "" (blank), not "Default" — treat
        # blank the same as Default or this stays permanently hidden
        "depends_on": "eval:!doc.navbar_style || doc.navbar_style=='Default'",
        "description": "Uses the deep brand maroon for the navbar even "
        "when the website is in light mode, so a gold/light logo stays "
        "readable — matching the emails. Turn off for a plain light "
        "navbar instead. Ignored when Navbar Style is Plain or Gradient.",
    },
    {
        "fieldname": "contact_email",
        "fieldtype": "Data",
        "label": "Footer Contact Email",
        "insert_after": "navbar_dark_bg",
        "description": "Shown in the footer Get in touch column.",
    },
    {
        "fieldname": "footer_contact_text",
        "fieldtype": "Small Text",
        "label": "Footer Contact Text",
        "insert_after": "contact_email",
        "description": "Short line above the contact email in the footer.",
    },
    {
        "fieldname": "footer_dark_bg",
        "fieldtype": "Check",
        "label": "Dark Footer in Light Mode",
        "default": "1",
        "insert_after": "footer_contact_text",
        "description": "Uses a deep brand-colored footer even in light "
        "mode, matching the navbar. Turn off for the original light "
        "cream footer.",
    },
    {
        "fieldname": "footer_color",
        "fieldtype": "Color",
        "label": "Footer Background Color",
        "insert_after": "footer_dark_bg",
        "description": "Optional custom flat footer background, "
        "overriding the dark/light footer above. Leave blank to use it.",
    },
    {
        "fieldname": "brand_colors_section",
        "fieldtype": "Section Break",
        "label": "Brand Colors",
        "insert_after": "footer_color",
    },
    {
        "fieldname": "brand_primary_color",
        "fieldtype": "Color",
        "label": "Brand Primary Color",
        "insert_after": "brand_colors_section",
        "description": "Deep/dark brand color (default #6B2416, deep "
        "maroon from the logo). Drives buttons, gradients and dark "
        "surfaces everywhere.",
    },
    {
        "fieldname": "brand_secondary_color",
        "fieldtype": "Color",
        "label": "Brand Secondary Color",
        "insert_after": "brand_primary_color",
        "description": "Lighter brand accent (default #B4691E, saffron "
        "gold from the logo sun). Both colors together re-theme the "
        "whole site.",
    },
    {
        "fieldname": "signup_terms_section",
        "fieldtype": "Section Break",
        "label": "Signup Terms",
        "insert_after": "brand_secondary_color",
    },
    {
        "fieldname": "require_terms",
        "fieldtype": "Check",
        "label": "Require Terms on Signup",
        "default": "0",
        "insert_after": "signup_terms_section",
        "description": 'Show an "I agree to the Terms & Conditions" '
        "checkbox on the signup form.",
    },
    {
        "fieldname": "terms_content",
        "fieldtype": "Text Editor",
        "label": "Terms & Conditions Content",
        "insert_after": "require_terms",
        "depends_on": "eval:doc.require_terms",
        "description": "Shown in the modal when a visitor clicks Terms & "
        "Conditions on signup.",
    },
]


def setup_website_defaults():
    """Create the Adi Settings custom fields and point the website
    home page at the SPA (only when home_page is unset, so an existing
    homepage is never stolen)."""
    from frappe.custom.doctype.custom_field.custom_field import (
        create_custom_fields,
    )

    fields = [dict(field) for field in ADI_SETTINGS_FIELDS]
    if not frappe.get_meta("Website Settings").has_field("adi_settings_tab"):
        fields[0]["insert_after"] = frappe.get_meta(
            "Website Settings"
        ).fields[-1].fieldname
    create_custom_fields({"Website Settings": fields})

    # branding tweaks next to the core fields they refine
    create_custom_fields(
        {
            "Website Settings": [
                {
                    "fieldname": "hide_footer_app_name",
                    "fieldtype": "Check",
                    "label": "Hide App Name in Footer",
                    "insert_after": "app_name",
                    "description": "The footer shows only the logo, "
                    "without the app name text next to it.",
                },
                {
                    "fieldname": "navbar_logo",
                    "fieldtype": "Attach Image",
                    "label": "Navbar Logo",
                    "insert_after": "banner_image",
                    "description": "Logo used only in the website "
                    "navbar. Leave empty to use Brand Image / App "
                    "Logo everywhere.",
                },
            ]
        }
    )

    # Web Page -> render through the GBS Next.js frontend instead of
    # Frappe's default Jinja/ql-editor template
    create_custom_fields(
        {
            "Web Page": [
                {
                    "fieldname": "custom_gbs_branded",
                    "fieldtype": "Check",
                    "label": "GBS Branded Page (Next.js)",
                    "insert_after": "published",
                    "description": "Renders this page inside the GBS "
                    "storefront (site header/footer, brand styling) "
                    "instead of Frappe's default page template.",
                }
            ]
        }
    )

    # Hindi names for the bilingual storefront
    create_custom_fields(
        {
            "Item": [
                {
                    "fieldname": "item_name_hi",
                    "fieldtype": "Data",
                    "label": "Item Name (Hindi)",
                    "insert_after": "item_name",
                    "translatable": 0,
                    "description": "Shown on the website in Hindi mode.",
                }
            ],
            "Item Group": [
                {
                    "fieldname": "group_name_hi",
                    "fieldtype": "Data",
                    "label": "Group Name (Hindi)",
                    "insert_after": "item_group_name",
                    "translatable": 0,
                    "description": "Shown on the website in Hindi mode.",
                }
            ],
        }
    )

    # payment mode chosen on the storefront checkout, shown on the order
    create_custom_fields(
        {
            "Sales Order": [
                {
                    "fieldname": "webstore_payment_method",
                    "fieldtype": "Data",
                    "label": "Website Payment Method",
                    "read_only": 1,
                    "insert_after": "order_type",
                    "translatable": 0,
                    "description": "Payment mode the customer picked on "
                    "the website checkout.",
                },
                {
                    "fieldname": "webstore_payment_status",
                    "fieldtype": "Select",
                    "label": "Website Payment Status",
                    "options": "\nPending\nPaid",
                    "read_only": 1,
                    "insert_after": "webstore_payment_method",
                    "description": "Online payment state for website "
                    "orders (Razorpay).",
                },
                {
                    "fieldname": "razorpay_order_id",
                    "fieldtype": "Data",
                    "label": "Razorpay Order ID",
                    "read_only": 1,
                    "hidden": 1,
                    "insert_after": "webstore_payment_status",
                    "translatable": 0,
                },
                {
                    "fieldname": "webstore_payment_reference",
                    "fieldtype": "Data",
                    "label": "Website Payment Reference (UTR)",
                    "read_only": 1,
                    "insert_after": "razorpay_order_id",
                    "translatable": 0,
                    "description": "UTR / transaction number the customer "
                    "entered for a manual UPI payment.",
                },
                {
                    "fieldname": "webstore_payment_proof",
                    "fieldtype": "Attach",
                    "label": "Website Payment Proof",
                    "read_only": 1,
                    "insert_after": "webstore_payment_reference",
                    "translatable": 0,
                    "description": "Payment screenshot the customer "
                    "uploaded for a manual UPI payment.",
                },
            ]
        }
    )

    # authorised signatory signature — printed on the Sales Order /
    # Sales Invoice / Shipment print formats when attached
    create_custom_fields(
        {
            "Company": [
                {
                    "fieldname": "custom_signature",
                    "fieldtype": "Attach Image",
                    "label": "Authorized Signature",
                    "insert_after": "company_logo",
                    "description": "Shown above \"Authorised Signatory\" "
                    "on the branded print formats when attached.",
                }
            ]
        }
    )

    # live website cart per customer (My Cart tab)
    customer_meta = frappe.get_meta("Customer")
    cart_tab_after = (
        "my_cart_tab"
        if customer_meta.has_field("my_cart_tab")
        else customer_meta.fields[-1].fieldname
    )
    create_custom_fields(
        {
            "Customer": [
                {
                    "fieldname": "my_cart_tab",
                    "fieldtype": "Tab Break",
                    "label": "My Cart",
                    "insert_after": cart_tab_after,
                },
                {
                    "fieldname": "webstore_cart",
                    "fieldtype": "Table",
                    "options": "AdiWebstore Cart Item",
                    "label": "Cart Items",
                    "insert_after": "my_cart_tab",
                    "description": "Live website cart — synced whenever "
                    "the logged-in customer changes their cart. Cleared "
                    "when they place the order.",
                },
                {
                    "fieldname": "cart_last_updated",
                    "fieldtype": "Datetime",
                    "label": "Cart Last Updated",
                    "read_only": 1,
                    "insert_after": "webstore_cart",
                },
                {
                    "fieldname": "cart_total",
                    "fieldtype": "Currency",
                    "label": "Cart Total",
                    "read_only": 1,
                    "insert_after": "cart_last_updated",
                },
            ]
        }
    )

    if not frappe.db.get_single_value("Website Settings", "home_page"):
        frappe.db.set_single_value("Website Settings", "home_page", "gbs")

    # GST-inclusive pricing defaults to ON, but only the first time this
    # field is seen — a Single's Check field with no Singles row reads
    # back as 0, not the JSON default, so seed it once and never again
    # (an admin's later choice, including turning it off, must stick).
    if not frappe.db.sql(
        "select 1 from `tabSingles` where doctype=%s and field=%s",
        ("AdiWebstore Settings", "gst_included_in_price"),
    ):
        frappe.db.set_single_value(
            "AdiWebstore Settings", "gst_included_in_price", 1
        )

    # Dark Navbar/Footer default to ON, but only the first time each
    # field is seen — a Single's Check field with no *non-empty*
    # Singles row reads back as 0, not the JSON default. Note: a row
    # can already exist with value NULL (Frappe inserts one when the
    # field is first added to the doctype) — checking "row exists" is
    # not enough, the value itself must be checked.
    def _singles_value_unset(field):
        row = frappe.db.sql(
            "select value from `tabSingles` where doctype=%s and field=%s",
            ("Website Settings", field),
        )
        return not row or row[0][0] in (None, "")

    for field in ("navbar_dark_bg", "footer_dark_bg"):
        if _singles_value_unset(field):
            frappe.db.set_single_value("Website Settings", field, 1)

    # Same quirk for the Select field itself — without this, the Desk
    # dropdown shows blank (not "Default") and depends_on conditions
    # keyed on it never match.
    if _singles_value_unset("navbar_style"):
        frappe.db.set_single_value("Website Settings", "navbar_style", "Default")

    _ensure_cod_charges_account()
    _ensure_welcome_email_template()
    _ensure_portal_menu()

    # SEO defaults for the AdiWebstore Settings → SEO tab — seeded only
    # while a field is still empty, so the admin's own edits always win.
    seo_defaults = {
        "seo_title": "Gita Book Shop — Hindu Religious Books Online",
        "seo_description": (
            "Authentic Gita Press editions of Bhagavad Gita, Ramayan, "
            "Puranas and karmkand granths, delivered across India. "
            "गीता, रामायण, पुराण एवं धार्मिक ग्रंथ — आपके द्वार तक।"
        ),
        "seo_keywords": (
            "gita press books, bhagavad gita hindi, ramcharitmanas, "
            "ramayan, puran books online, hindu religious books, "
            "dharmik granth, gita book shop"
        ),
        "seo_og_image": frappe.db.get_single_value(
            "Website Settings", "app_logo"
        ),
    }
    for field, value in seo_defaults.items():
        if value and not frappe.db.get_single_value(
            "AdiWebstore Settings", field
        ):
            frappe.db.set_single_value("AdiWebstore Settings", field, value)

    # SEO: a sensible robots.txt once, unless the admin wrote their own
    if not frappe.db.get_single_value("Website Settings", "robots_txt"):
        site_url = frappe.utils.get_url()
        frappe.db.set_single_value(
            "Website Settings",
            "robots_txt",
            "\n".join(
                [
                    "User-agent: *",
                    "Allow: /",
                    "Disallow: /app/",
                    "Disallow: /api/",
                    "Disallow: /gbs/en/admin",
                    "Disallow: /gbs/hi/admin",
                    "Disallow: /gbs/en/checkout",
                    "Disallow: /gbs/hi/checkout",
                    "Disallow: /gbs/en/my-account",
                    "Disallow: /gbs/hi/my-account",
                    "Disallow: /gbs/en/order",
                    "Disallow: /gbs/hi/order",
                    "",
                    f"Sitemap: {site_url}/sitemap.xml",
                ]
            ),
        )
    frappe.clear_cache()


WELCOME_EMAIL_TEMPLATE_NAME = "Gita Book Shop Welcome"

# Branded new-user email. Rendered by Frappe with the welcome-mail args:
# first_name, user (email), link (set-password URL), site_url, login_url.
# Table layout + inline styles because email clients ignore stylesheets.
WELCOME_EMAIL_HTML = """\
<meta name="color-scheme" content="light only">
<meta name="supported-color-schemes" content="light only">
<div style="margin:0;padding:24px 12px;background:#f6ede4;background-image:linear-gradient(#f6ede4,#f6ede4);font-family:Arial,Helvetica,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"
         style="max-width:560px;margin:0 auto;background:#ffffff;background-image:linear-gradient(#ffffff,#ffffff);border-radius:12px;overflow:hidden;border:1px solid #eadfd2;">
    <tr>
      <td style="background:#6b2416;background-image:linear-gradient(#6b2416,#6b2416);padding:28px 32px;text-align:center;">
        <!--BRAND-->
        <div style="font-size:13px;color:#ddbc9a;margin-top:6px;">धार्मिक ग्रंथ &mdash; आपके द्वार तक</div>
      </td>
    </tr>
    <tr>
      <td style="padding:32px;">
        <p style="margin:0 0 6px;font-size:18px;font-weight:bold;color:#30100a;">
          Namaste {{ first_name }} 🙏
        </p>
        <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#5c4a3f;">
          Welcome to <b>Gita Book Shop</b>! Your account has been created with the
          login id <b>{{ user }}</b>. Set your password to start ordering authentic
          Gita Press granths, delivered across India and abroad.
        </p>
        <p style="margin:0 0 24px;font-size:14px;line-height:1.6;color:#5c4a3f;">
          गीता बुक शॉप में आपका स्वागत है! अपना पासवर्ड सेट करने के लिए नीचे दिए
          गए बटन पर क्लिक करें।
        </p>
        <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 auto 24px;">
          <tr>
            <td style="border-radius:8px;background:#6b2416;background-image:linear-gradient(#6b2416,#6b2416);">
              <a href="{{ link }}"
                 style="display:inline-block;padding:13px 34px;font-size:15px;font-weight:bold;color:#ffffff;text-decoration:none;border-radius:8px;">
                Set Password &amp; Start Shopping
              </a>
            </td>
          </tr>
        </table>
        <p style="margin:0 0 8px;font-size:12px;line-height:1.6;color:#9f7168;">
          If the button doesn't work, copy and paste this link into your browser:
        </p>
        <p style="margin:0;font-size:12px;line-height:1.5;word-break:break-all;">
          <a href="{{ link }}" style="color:#b4691e;">{{ link }}</a>
        </p>
      </td>
    </tr>
    <tr>
      <td style="padding:20px 32px;background:#fbf6f2;background-image:linear-gradient(#fbf6f2,#fbf6f2);border-top:1px solid #eadfd2;text-align:center;">
        <p style="margin:0 0 4px;font-size:12px;color:#9f7168;">
          Gita Book Shop &middot; <a href="{{ site_url }}" style="color:#b4691e;text-decoration:none;">gitabookshop.com</a>
        </p>
        <p style="margin:0;font-size:11px;color:#b8a297;">
          You received this email because an account was created for you at Gita Book Shop.
        </p>
      </td>
    </tr>
  </table>
</div>
"""


SOCIAL_WELCOME_TEMPLATE_NAME = "Gita Book Shop Google Welcome"

# Welcome for first-time Google/social signups — they're already logged
# in, so no set-password button; rendered with {{ first_name }}.
SOCIAL_WELCOME_HTML = """\
<meta name="color-scheme" content="light only">
<meta name="supported-color-schemes" content="light only">
<div style="margin:0;padding:24px 12px;background:#f6ede4;background-image:linear-gradient(#f6ede4,#f6ede4);font-family:Arial,Helvetica,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"
         style="max-width:560px;margin:0 auto;background:#ffffff;background-image:linear-gradient(#ffffff,#ffffff);border-radius:12px;overflow:hidden;border:1px solid #eadfd2;">
    <tr>
      <td style="background:#6b2416;background-image:linear-gradient(#6b2416,#6b2416);padding:28px 32px;text-align:center;">
        <!--BRAND-->
        <div style="font-size:13px;color:#ddbc9a;margin-top:6px;">धार्मिक ग्रंथ &mdash; आपके द्वार तक</div>
      </td>
    </tr>
    <tr>
      <td style="padding:32px;">
        <p style="margin:0 0 6px;font-size:18px;font-weight:bold;color:#30100a;">
          Namaste {{ first_name }} 🙏
        </p>
        <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#5c4a3f;">
          Welcome to <b>Gita Book Shop</b>! Your account is ready and
          you're signed in with Google — no password needed. Explore
          authentic Gita Press granths, delivered across India and abroad.
        </p>
        <p style="margin:0 0 24px;font-size:14px;line-height:1.6;color:#5c4a3f;">
          गीता बुक शॉप में आपका स्वागत है! आपका खाता तैयार है — अभी
          अपनी पसंद के धार्मिक ग्रंथ चुनें।
        </p>
        <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 auto 24px;">
          <tr>
            <td style="border-radius:8px;background:#6b2416;background-image:linear-gradient(#6b2416,#6b2416);">
              <a href="<!--SITEURL-->/gbs/en/shop"
                 style="display:inline-block;padding:13px 34px;font-size:15px;font-weight:bold;color:#ffffff;text-decoration:none;border-radius:8px;">
                Start Shopping
              </a>
            </td>
          </tr>
        </table>
        <p style="margin:0;font-size:12px;line-height:1.6;color:#9f7168;">
          Tip: you always log in with Google — but if you'd also like a
          password, you can set one anytime from My Account.
        </p>
      </td>
    </tr>
    <tr>
      <td style="padding:20px 32px;background:#fbf6f2;background-image:linear-gradient(#fbf6f2,#fbf6f2);border-top:1px solid #eadfd2;text-align:center;">
        <p style="margin:0 0 4px;font-size:12px;color:#9f7168;">
          Gita Book Shop &middot; <a href="<!--SITEURL-->" style="color:#b4691e;text-decoration:none;">gitabookshop.com</a>
        </p>
        <p style="margin:0;font-size:11px;color:#b8a297;">
          You received this email because an account was created for you at Gita Book Shop.
        </p>
      </td>
    </tr>
  </table>
</div>
"""

RESET_EMAIL_TEMPLATE_NAME = "Gita Book Shop Password Reset"

# Rendered with the reset-mail args: first_name, user, link, login_url.
RESET_EMAIL_HTML = """\
<meta name="color-scheme" content="light only">
<meta name="supported-color-schemes" content="light only">
<div style="margin:0;padding:24px 12px;background:#f6ede4;background-image:linear-gradient(#f6ede4,#f6ede4);font-family:Arial,Helvetica,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"
         style="max-width:560px;margin:0 auto;background:#ffffff;background-image:linear-gradient(#ffffff,#ffffff);border-radius:12px;overflow:hidden;border:1px solid #eadfd2;">
    <tr>
      <td style="background:#6b2416;background-image:linear-gradient(#6b2416,#6b2416);padding:28px 32px;text-align:center;">
        <!--BRAND-->
        <div style="font-size:13px;color:#ddbc9a;margin-top:6px;">धार्मिक ग्रंथ &mdash; आपके द्वार तक</div>
      </td>
    </tr>
    <tr>
      <td style="padding:32px;">
        <p style="margin:0 0 6px;font-size:18px;font-weight:bold;color:#30100a;">
          Namaste {{ first_name }} 🙏
        </p>
        <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#5c4a3f;">
          We received a request to reset the password for
          <b>{{ user }}</b> at Gita Book Shop. Click the button below to
          choose a new password.
        </p>
        <p style="margin:0 0 24px;font-size:14px;line-height:1.6;color:#5c4a3f;">
          आपके गीता बुक शॉप खाते का पासवर्ड रीसेट करने का अनुरोध मिला है।
          नया पासवर्ड सेट करने के लिए नीचे दिए गए बटन पर क्लिक करें।
        </p>
        <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 auto 24px;">
          <tr>
            <td style="border-radius:8px;background:#6b2416;background-image:linear-gradient(#6b2416,#6b2416);">
              <a href="{{ link }}"
                 style="display:inline-block;padding:13px 34px;font-size:15px;font-weight:bold;color:#ffffff;text-decoration:none;border-radius:8px;">
                Reset Password
              </a>
            </td>
          </tr>
        </table>
        <p style="margin:0 0 8px;font-size:12px;line-height:1.6;color:#9f7168;">
          If the button doesn't work, copy and paste this link into your browser:
        </p>
        <p style="margin:0 0 16px;font-size:12px;line-height:1.5;word-break:break-all;">
          <a href="{{ link }}" style="color:#b4691e;">{{ link }}</a>
        </p>
        <p style="margin:0;font-size:12px;line-height:1.6;color:#9f7168;">
          If you didn't request a password reset, you can safely ignore
          this email — your password will stay unchanged.
        </p>
      </td>
    </tr>
    <tr>
      <td style="padding:20px 32px;background:#fbf6f2;background-image:linear-gradient(#fbf6f2,#fbf6f2);border-top:1px solid #eadfd2;text-align:center;">
        <p style="margin:0;font-size:12px;color:#9f7168;">
          Gita Book Shop &middot; <a href="<!--SITEURL-->" style="color:#b4691e;text-decoration:none;">gitabookshop.com</a>
        </p>
      </td>
    </tr>
  </table>
</div>
"""

CONTACT_REPLY_TEMPLATE_NAME = "Gita Book Shop Contact Reply"

# Auto-reply sent to whoever submits the /contact page form. Rendered
# with: name, message, subject.
CONTACT_REPLY_HTML = """\
<meta name="color-scheme" content="light only">
<meta name="supported-color-schemes" content="light only">
<div style="margin:0;padding:24px 12px;background:#f6ede4;background-image:linear-gradient(#f6ede4,#f6ede4);font-family:Arial,Helvetica,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"
         style="max-width:560px;margin:0 auto;background:#ffffff;background-image:linear-gradient(#ffffff,#ffffff);border-radius:12px;overflow:hidden;border:1px solid #eadfd2;">
    <tr>
      <td style="background:#6b2416;background-image:linear-gradient(#6b2416,#6b2416);padding:28px 32px;text-align:center;">
        <!--BRAND-->
        <div style="font-size:13px;color:#ddbc9a;margin-top:6px;">धार्मिक ग्रंथ &mdash; आपके द्वार तक</div>
      </td>
    </tr>
    <tr>
      <td style="padding:32px;">
        <p style="margin:0 0 6px;font-size:18px;font-weight:bold;color:#30100a;">
          Namaste {{ name }} 🙏
        </p>
        <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#5c4a3f;">
          Thank you for reaching out to <b>Gita Book Shop</b>. We've
          received your message and will get back to you at the
          earliest — usually within 24 hours.
        </p>
        <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#5c4a3f;">
          गीता बुक शॉप से संपर्क करने के लिए धन्यवाद। हमें आपका संदेश
          मिल गया है और हम जल्द ही आपसे संपर्क करेंगे।
        </p>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"
               style="background:#fbf6f2;background-image:linear-gradient(#fbf6f2,#fbf6f2);border:1px solid #eadfd2;border-radius:8px;margin:0 0 24px;">
          <tr>
            <td style="padding:14px 18px;">
              <p style="margin:0 0 4px;font-size:11px;font-weight:bold;letter-spacing:.04em;color:#9f7168;text-transform:uppercase;">
                {{ subject }}
              </p>
              <p style="margin:0;font-size:13px;line-height:1.6;color:#5c4a3f;white-space:pre-wrap;">{{ message }}</p>
            </td>
          </tr>
        </table>
        <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 auto;">
          <tr>
            <td style="border-radius:8px;background:#6b2416;background-image:linear-gradient(#6b2416,#6b2416);">
              <a href="<!--SITEURL-->/gbs/en/shop"
                 style="display:inline-block;padding:12px 30px;font-size:14px;font-weight:bold;color:#ffffff;text-decoration:none;border-radius:8px;">
                Browse Books
              </a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
    <tr>
      <td style="padding:20px 32px;background:#fbf6f2;background-image:linear-gradient(#fbf6f2,#fbf6f2);border-top:1px solid #eadfd2;text-align:center;">
        <p style="margin:0;font-size:12px;color:#9f7168;">
          Gita Book Shop &middot; <a href="<!--SITEURL-->" style="color:#b4691e;text-decoration:none;">gitabookshop.com</a>
        </p>
      </td>
    </tr>
  </table>
</div>
"""

WELCOME_BACK_TEMPLATE_NAME = "Gita Book Shop Welcome Back"

# Sent when an unsubscribed reader subscribes again from the footer.
# Rendered with: email, email_group.
WELCOME_BACK_HTML = """\
<meta name="color-scheme" content="light only">
<meta name="supported-color-schemes" content="light only">
<div style="margin:0;padding:24px 12px;background:#f6ede4;background-image:linear-gradient(#f6ede4,#f6ede4);font-family:Arial,Helvetica,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"
         style="max-width:560px;margin:0 auto;background:#ffffff;background-image:linear-gradient(#ffffff,#ffffff);border-radius:12px;overflow:hidden;border:1px solid #eadfd2;">
    <tr>
      <td style="background:#6b2416;background-image:linear-gradient(#6b2416,#6b2416);padding:28px 32px;text-align:center;">
        <!--BRAND-->
        <div style="font-size:13px;color:#ddbc9a;margin-top:6px;">धार्मिक ग्रंथ &mdash; आपके द्वार तक</div>
      </td>
    </tr>
    <tr>
      <td style="padding:32px;">
        <p style="margin:0 0 6px;font-size:18px;font-weight:bold;color:#30100a;">
          Welcome back 🙏 आपका पुनः स्वागत है!
        </p>
        <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#5c4a3f;">
          Great to have you with us again — <b>{{ email }}</b> is
          subscribed to the <b>Gita Book Shop</b> newsletter once more.
          New granths, special collections and festival offers are on
          their way to you.
        </p>
        <p style="margin:0 0 24px;font-size:14px;line-height:1.6;color:#5c4a3f;">
          आपको फिर से हमारे साथ पाकर खुशी हुई! नए धार्मिक ग्रंथ, विशेष
          संग्रह और त्योहार ऑफ़र की जानकारी अब फिर से आपके ईमेल पर
          मिलेगी।
        </p>
        <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 auto;">
          <tr>
            <td style="border-radius:8px;background:#6b2416;background-image:linear-gradient(#6b2416,#6b2416);">
              <a href="<!--SITEURL-->/gbs/en/shop"
                 style="display:inline-block;padding:13px 34px;font-size:15px;font-weight:bold;color:#ffffff;text-decoration:none;border-radius:8px;">
                Browse Books
              </a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
    <tr>
      <td style="padding:20px 32px;background:#fbf6f2;background-image:linear-gradient(#fbf6f2,#fbf6f2);border-top:1px solid #eadfd2;text-align:center;">
        <p style="margin:0 0 4px;font-size:12px;color:#9f7168;">
          Gita Book Shop &middot; <a href="<!--SITEURL-->" style="color:#b4691e;text-decoration:none;">gitabookshop.com</a>
        </p>
        <p style="margin:0;font-size:11px;color:#b8a297;">
          You received this email because you re-subscribed on our website.
        </p>
      </td>
    </tr>
  </table>
</div>
"""

NEWSLETTER_WRAPPER_TEMPLATE_NAME = "Gita Book Shop Newsletter"

# Brand shell for newsletters — the composed newsletter body is rendered
# into {{ message }} at send time.
NEWSLETTER_WRAPPER_HTML = """\
<meta name="color-scheme" content="light only">
<meta name="supported-color-schemes" content="light only">
<div style="margin:0;padding:24px 12px;background:#f6ede4;background-image:linear-gradient(#f6ede4,#f6ede4);font-family:Arial,Helvetica,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"
         style="max-width:600px;margin:0 auto;background:#ffffff;background-image:linear-gradient(#ffffff,#ffffff);border-radius:12px;overflow:hidden;border:1px solid #eadfd2;">
    <tr>
      <td style="background:#6b2416;background-image:linear-gradient(#6b2416,#6b2416);padding:28px 32px;text-align:center;">
        <!--BRAND-->
        <div style="font-size:13px;color:#ddbc9a;margin-top:6px;">धार्मिक ग्रंथ &mdash; आपके द्वार तक</div>
      </td>
    </tr>
    <tr>
      <td style="padding:32px;font-size:14px;line-height:1.7;color:#3d2f28;">
        {{ message }}
      </td>
    </tr>
    <tr>
      <td style="padding:0 32px 28px;text-align:center;">
        <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 auto;">
          <tr>
            <td style="border-radius:8px;background:#6b2416;background-image:linear-gradient(#6b2416,#6b2416);">
              <a href="<!--SITEURL-->/gbs/en/shop"
                 style="display:inline-block;padding:12px 30px;font-size:14px;font-weight:bold;color:#ffffff;text-decoration:none;border-radius:8px;">
                Browse Books
              </a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
    <tr>
      <td style="padding:20px 32px;background:#fbf6f2;background-image:linear-gradient(#fbf6f2,#fbf6f2);border-top:1px solid #eadfd2;text-align:center;">
        <p style="margin:0 0 4px;font-size:12px;color:#9f7168;">
          Gita Book Shop &middot; <a href="<!--SITEURL-->" style="color:#b4691e;text-decoration:none;">gitabookshop.com</a>
        </p>
        <p style="margin:0;font-size:11px;color:#b8a297;">
          You received this email because you subscribed to our newsletter.
        </p>
      </td>
    </tr>
  </table>
</div>
"""

NEWSLETTER_EMAIL_TEMPLATE_NAME = "Gita Book Shop Newsletter Welcome"

# Email Group welcome mails are rendered with only: email, email_group.
NEWSLETTER_EMAIL_HTML = """\
<meta name="color-scheme" content="light only">
<meta name="supported-color-schemes" content="light only">
<div style="margin:0;padding:24px 12px;background:#f6ede4;background-image:linear-gradient(#f6ede4,#f6ede4);font-family:Arial,Helvetica,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"
         style="max-width:560px;margin:0 auto;background:#ffffff;background-image:linear-gradient(#ffffff,#ffffff);border-radius:12px;overflow:hidden;border:1px solid #eadfd2;">
    <tr>
      <td style="background:#6b2416;background-image:linear-gradient(#6b2416,#6b2416);padding:28px 32px;text-align:center;">
        <!--BRAND-->
        <div style="font-size:13px;color:#ddbc9a;margin-top:6px;">धार्मिक ग्रंथ &mdash; आपके द्वार तक</div>
      </td>
    </tr>
    <tr>
      <td style="padding:32px;">
        <p style="margin:0 0 6px;font-size:18px;font-weight:bold;color:#30100a;">
          Namaste 🙏 You're subscribed!
        </p>
        <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#5c4a3f;">
          Thank you for joining the <b>Gita Book Shop</b> newsletter.
          You'll now hear about newly arrived granths, special
          collections and festival offers — straight to
          <b>{{ email }}</b>.
        </p>
        <p style="margin:0 0 24px;font-size:14px;line-height:1.6;color:#5c4a3f;">
          गीता बुक शॉप न्यूज़लेटर से जुड़ने के लिए धन्यवाद! नए धार्मिक
          ग्रंथ, विशेष संग्रह और त्योहार ऑफ़र की जानकारी अब सीधे आपके
          ईमेल पर मिलेगी।
        </p>
        <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 auto;">
          <tr>
            <td style="border-radius:8px;background:#6b2416;background-image:linear-gradient(#6b2416,#6b2416);">
              <a href="<!--SITEURL-->/gbs/en/shop"
                 style="display:inline-block;padding:13px 34px;font-size:15px;font-weight:bold;color:#ffffff;text-decoration:none;border-radius:8px;">
                Browse Books
              </a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
    <tr>
      <td style="padding:20px 32px;background:#fbf6f2;background-image:linear-gradient(#fbf6f2,#fbf6f2);border-top:1px solid #eadfd2;text-align:center;">
        <p style="margin:0 0 4px;font-size:12px;color:#9f7168;">
          Gita Book Shop &middot; <a href="<!--SITEURL-->" style="color:#b4691e;text-decoration:none;">gitabookshop.com</a>
        </p>
        <p style="margin:0;font-size:11px;color:#b8a297;">
          You received this email because you subscribed on our website.
        </p>
      </td>
    </tr>
  </table>
</div>
"""


def _branded_email_html(html):
    """Bake the site's own logo into the header (email clients need
    absolute URLs) — brand text as the fallback — and resolve the
    site-URL token used by footers and buttons."""
    logo = frappe.db.get_single_value(
        "Website Settings", "banner_image"
    ) or frappe.db.get_single_value("Website Settings", "app_logo")
    if logo:
        brand = (
            f'<img src="{frappe.utils.get_url(logo)}" alt="Gita Book Shop" '
            'style="height:52px;max-width:220px;" />'
        )
    else:
        brand = (
            '<div style="font-size:22px;font-weight:bold;color:#ffffff;'
            'letter-spacing:.5px;">Gita Book Shop</div>'
        )
    return html.replace("<!--BRAND-->", brand).replace(
        "<!--SITEURL-->", frappe.utils.get_url()
    )


def _welcome_email_html():
    return _branded_email_html(WELCOME_EMAIL_HTML)


def _create_email_template(name, subject, html, fallback_response):
    if frappe.db.exists("Email Template", name):
        return
    frappe.get_doc(
        {
            "doctype": "Email Template",
            "__newname": name,
            "subject": subject,
            "use_html": 1,
            "response_html": _branded_email_html(html),
            # plain-text body for the rich-text tab — Frappe sends
            # response_html when use_html is on
            "response": fallback_response,
        }
    ).insert(ignore_permissions=True)


def _ensure_welcome_email_template():
    """Ship the branded transactional emails: create the Email Template
    documents once, and point the relevant settings at them while those
    settings are still empty (an admin's later choice always wins)."""
    _create_email_template(
        WELCOME_EMAIL_TEMPLATE_NAME,
        "Welcome to Gita Book Shop — गीता बुक शॉप में आपका स्वागत है 🙏",
        WELCOME_EMAIL_HTML,
        (
            "<p>Namaste {{ first_name }},</p>"
            "<p>Welcome to Gita Book Shop! Your login id is "
            "{{ user }}. Set your password here: "
            '<a href="{{ link }}">{{ link }}</a></p>'
        ),
    )
    _create_email_template(
        SOCIAL_WELCOME_TEMPLATE_NAME,
        "Welcome to Gita Book Shop — गीता बुक शॉप में आपका स्वागत है 🙏",
        SOCIAL_WELCOME_HTML,
        (
            "<p>Namaste {{ first_name }},</p>"
            "<p>Welcome to Gita Book Shop! Your account is ready — "
            "you're signed in with Google.</p>"
        ),
    )
    _create_email_template(
        RESET_EMAIL_TEMPLATE_NAME,
        "Reset your Gita Book Shop password — पासवर्ड रीसेट करें",
        RESET_EMAIL_HTML,
        (
            "<p>Namaste {{ first_name }},</p>"
            "<p>Reset the password for {{ user }} here: "
            '<a href="{{ link }}">{{ link }}</a>. If you didn\'t ask '
            "for this, ignore this email.</p>"
        ),
    )
    _create_email_template(
        NEWSLETTER_EMAIL_TEMPLATE_NAME,
        "You're subscribed to Gita Book Shop 🙏 — सदस्यता सफल",
        NEWSLETTER_EMAIL_HTML,
        (
            "<p>Namaste,</p><p>Thank you for subscribing to the "
            "Gita Book Shop newsletter with {{ email }}.</p>"
        ),
    )
    _create_email_template(
        WELCOME_BACK_TEMPLATE_NAME,
        "Welcome back to Gita Book Shop 🙏 — आपका पुनः स्वागत है",
        WELCOME_BACK_HTML,
        (
            "<p>Welcome back!</p><p>{{ email }} is subscribed to the "
            "Gita Book Shop newsletter again.</p>"
        ),
    )
    _create_email_template(
        NEWSLETTER_WRAPPER_TEMPLATE_NAME,
        "{{ subject }}",
        NEWSLETTER_WRAPPER_HTML,
        "{{ message }}",
    )
    _create_email_template(
        CONTACT_REPLY_TEMPLATE_NAME,
        "We've received your message — गीता बुक शॉप को आपका संदेश मिल गया",
        CONTACT_REPLY_HTML,
        (
            "<p>Namaste {{ name }},</p>"
            "<p>Thank you for reaching out. We've received your "
            "message and will get back to you soon.</p>"
            "<p>{{ subject }}: {{ message }}</p>"
        ),
    )

    # per-group welcome-back template (sent on re-subscribe)
    from frappe.custom.doctype.custom_field.custom_field import (
        create_custom_fields as _ccf_group,
    )

    _ccf_group(
        {
            "Email Group": [
                {
                    "fieldname": "custom_welcome_back_template",
                    "fieldtype": "Link",
                    "options": "Email Template",
                    "label": "Welcome Back Email Template",
                    "insert_after": "welcome_email_template",
                    "description": "Sent when an unsubscribed reader "
                    "subscribes again. Falls back to the Welcome Email "
                    "Template when empty.",
                }
            ]
        }
    )

    # Published newsletters should be readable by anyone — Frappe's
    # Newsletter doctype ships without "Allow Guest To View", so the
    # public archive page 404s for visitors until this is set.
    from frappe.custom.doctype.property_setter.property_setter import (
        make_property_setter,
    )

    if not frappe.db.exists(
        "Property Setter",
        {"doc_type": "Newsletter", "property": "allow_guest_to_view"},
    ):
        make_property_setter(
            "Newsletter",
            None,
            "allow_guest_to_view",
            1,
            "Check",
            for_doctype=True,
        )

    # Newsletter → design template picker (used by the admin panel)
    from frappe.custom.doctype.custom_field.custom_field import (
        create_custom_fields as _ccf,
    )

    _ccf(
        {
            "Newsletter": [
                {
                    "fieldname": "custom_email_template",
                    "fieldtype": "Link",
                    "options": "Email Template",
                    "label": "Design Template (Email Template)",
                    "insert_after": "content_type",
                    "description": "Brand wrapper the newsletter body is "
                    "placed into ({{ message }} placeholder). Used by the "
                    "website Admin Panel when sending.",
                }
            ]
        }
    )

    if not frappe.db.get_single_value("System Settings", "welcome_email_template"):
        frappe.db.set_single_value(
            "System Settings",
            "welcome_email_template",
            WELCOME_EMAIL_TEMPLATE_NAME,
        )
    if not frappe.db.get_single_value("System Settings", "reset_password_template"):
        frappe.db.set_single_value(
            "System Settings",
            "reset_password_template",
            RESET_EMAIL_TEMPLATE_NAME,
        )

    # newsletter welcome — attach to the footer-signup Email Group
    if not frappe.db.exists("Email Group", "Website"):
        frappe.get_doc({"doctype": "Email Group", "title": "Website"}).insert(
            ignore_permissions=True
        )
    registration_template = frappe.db.get_single_value(
        "System Settings", "welcome_email_template"
    )
    website_template = frappe.db.get_value(
        "Email Group", "Website", "welcome_email_template"
    )
    if not website_template:
        frappe.db.set_value(
            "Email Group",
            "Website",
            "welcome_email_template",
            NEWSLETTER_EMAIL_TEMPLATE_NAME,
        )
    if not frappe.db.get_value(
        "Email Group", "Website", "custom_welcome_back_template"
    ):
        frappe.db.set_value(
            "Email Group",
            "Website",
            "custom_welcome_back_template",
            WELCOME_BACK_TEMPLATE_NAME,
        )
    # group that collects every new account (see on_user_created)
    if not frappe.db.exists("Email Group", USERS_EMAIL_GROUP):
        frappe.get_doc(
            {
                "doctype": "Email Group",
                "title": USERS_EMAIL_GROUP,
                "welcome_email_template": None,
                "confirmation_email_template": None,
            }
        ).insert(ignore_permissions=True)

    # any group that wrongly inherited the account-registration template
    # via Frappe's global-defaults fill (same fieldname on both
    # doctypes) gets the newsletter welcome instead
    if registration_template:
        for group in frappe.get_all(
            "Email Group",
            filters={"welcome_email_template": registration_template},
            pluck="name",
        ):
            frappe.db.set_value(
                "Email Group",
                group,
                "welcome_email_template",
                NEWSLETTER_EMAIL_TEMPLATE_NAME,
            )

    # sender address shown at the bottom of every outgoing email
    # (System Settings → Email Footer Address). Frappe reads it from
    # global defaults, so keep both stores in sync.
    if not frappe.db.get_default("email_footer_address"):
        footer_address = (
            frappe.db.get_single_value("Website Settings", "address")
            or "Gita Book Shop · gitabookshop.com"
        )
        frappe.db.set_single_value(
            "System Settings", "email_footer_address", footer_address
        )
        frappe.db.set_default("email_footer_address", footer_address)


# the storefront's My Account sidebar for customers, seeded as Portal
# Settings custom menu. Every row carries a reference_doctype because
# Frappe's migrate deletes custom rows without one — that's why
# hand-made custom menus kept vanishing after bench migrate.
PORTAL_CUSTOM_MENU = [
    ("Orders", "/orders", "Sales Order", "Customer"),
    ("Invoices", "/invoices", "Sales Invoice", "Customer"),
    ("Shipments", "/shipments", "Delivery Note", "Customer"),
    ("Issues", "/issues", "Issue", "Customer"),
    ("Addresses", "/addresses", "Address", "Customer"),
    ("Newsletter", "/newsletters", "Newsletter", "Customer"),
    ("Blog", "/blog", "Blog Post", "Customer"),
]

# protects admin-made rows for these SPA routes from the same cleanup
_PORTAL_ROUTE_REF_DOCTYPES = dict(
    PORTAL_ROUTE_DOCTYPES, newsletters="Newsletter", blog="Blog Post"
)


def _ensure_portal_menu():
    """Seed the customer My Account menu (custom_menu) and repair any
    existing custom rows migrate would otherwise delete."""
    portal = frappe.get_doc("Portal Settings")
    changed = False

    # existing custom rows without a reference doctype get one where we
    # can infer it — otherwise the next migrate silently removes them
    for row in portal.get("custom_menu"):
        if not row.reference_doctype:
            mapped = _PORTAL_ROUTE_REF_DOCTYPES.get(
                (row.route or "").strip("/ ").lower()
            )
            if mapped and frappe.db.exists("DocType", mapped):
                row.reference_doctype = mapped
                changed = True

    existing_routes = {
        (row.route or "").strip() for row in portal.get("custom_menu")
    }
    for title, route, ref_doctype, role in PORTAL_CUSTOM_MENU:
        if route in existing_routes:
            continue
        if not frappe.db.exists("DocType", ref_doctype):
            continue
        portal.append(
            "custom_menu",
            {
                "title": title,
                "route": route,
                "reference_doctype": ref_doctype,
                "role": role,
                "enabled": 1,
            },
        )
        changed = True

    if changed:
        # the SPA renders these sections itself — standard menu off
        portal.hide_standard_menu = 1
        portal.save(ignore_permissions=True)


def _ensure_cod_charges_account():
    """Auto-create a 'COD Charges' income ledger under the storefront's
    company — the same way ERPNext seeds its own default accounts —
    so admins have a ready-made account to pick in AdiWebstore Settings
    → Cash on Delivery instead of having to create one by hand first."""
    try:
        company_name = _webstore(
            "company",
            frappe.db.get_single_value("Webshop Settings", "company")
            or frappe.defaults.get_global_default("company"),
        )
        if not company_name or not frappe.db.exists("Company", company_name):
            return

        company = frappe.get_cached_doc("Company", company_name)
        account_name = f"COD Charges - {company.abbr}"
        if frappe.db.exists("Account", account_name):
            return

        parent_account = f"Indirect Income - {company.abbr}"
        if not frappe.db.exists("Account", parent_account):
            return

        frappe.get_doc(
            {
                "doctype": "Account",
                "account_name": "COD Charges",
                "company": company_name,
                "parent_account": parent_account,
                "is_group": 0,
                "root_type": "Income",
                "report_type": "Profit and Loss",
                "account_type": "Income Account",
                "account_currency": company.default_currency,
            }
        ).insert(ignore_permissions=True)
    except Exception:
        frappe.log_error(
            frappe.get_traceback(), "webstore: COD Charges account setup failed"
        )


def on_app_install():
    """after_install hook — configure whichever site the app is being
    installed on. Never blocks the install."""
    try:
        setup_website_defaults()
    except Exception:
        frappe.log_error(
            frappe.get_traceback(), "gitabook_next SPA website setup failed"
        )


def on_app_migrate():
    """after_migrate hook — custom fields grow with every release, so
    re-sync them on each `bench migrate` (create_custom_fields updates
    existing fields and adds missing ones; it never drops data)."""
    try:
        setup_website_defaults()
    except Exception:
        frappe.log_error(
            frappe.get_traceback(), "gitabook_next migrate field sync failed"
        )


# Frappe pages that now live in the SPA. Redirected in before_request
# (not website_redirects) because Frappe's redirect rules cache by bare
# path and drop query strings — and v15 has no forward_query_parameters
# at all. This preserves ?key= / ?redirect-to= on every Frappe version.
# Frappe/webshop server pages -> their SPA equivalents. Keys are the
# request path (stripped), values the /gbs/<path> to land on.
SPA_REDIRECT_ROUTES = {
    "login": "login",
    "update-password": "update-password",
    "unsubscribe": "unsubscribe",
    "about": "about",
    "contact": "contact",
    # webshop's server-rendered store pages — the SPA owns these flows
    "all-products": "shop",
    "shop-by-category": "shop",
    "cart": "cart",
    "wishlist": "shop",
    "orders": "my-account",
    "order": "my-account",
    "product_search": "search",
    "customer_reviews": "shop",
}

# first path segments that must never be considered for SPA redirects
_SPA_REDIRECT_SKIP = frozenset(
    {
        "gbs",
        "app",
        "api",
        "assets",
        "files",
        "private",
        "socket.io",
        "sitemap.xml",
        "robots.txt",
    }
)


def _webshop_route_target(path):
    """Webshop's generated pages (Website Item / Item Group routes), and
    Web Pages opted into GBS branding, -> their SPA URLs. Cached per
    path so the before_request hook stays cheap; cache clears with the
    site cache on migrate."""
    from urllib.parse import quote

    cached = frappe.cache.hget("gbs_spa_route_targets", path)
    if cached is not None:
        return cached or None

    target = ""
    branded_page = frappe.db.get_value(
        "Web Page",
        {"route": path, "published": 1, "custom_gbs_branded": 1},
        "name",
    )
    if branded_page:
        target = f"/gbs/pages?name={quote(branded_page)}"
        frappe.cache.hset("gbs_spa_route_targets", path, target)
        return target

    website_item = frappe.db.get_value(
        "Website Item", {"route": path, "published": 1}, "name"
    )
    if website_item:
        target = f"/gbs/product?name={quote(website_item)}"
    else:
        group = frappe.db.get_value(
            "Item Group", {"route": path, "show_in_website": 1}, "name"
        )
        if group:
            target = f"/gbs/shop?group={quote(group)}"
    frappe.cache.hset("gbs_spa_route_targets", path, target)
    return target or None


def spa_redirects():
    """before_request hook — send Frappe's/webshop's server-rendered
    pages to the SPA so visitors (and crawlers) always land on /gbs.

    Raises a werkzeug HTTPException carrying the redirect response:
    frappe.Redirect is only understood inside the website renderer,
    while app.py returns HTTPException responses on every Frappe
    version. Static page hops use 301 so search engines transfer
    ranking to the SPA URLs; /login stays 302 (never cache a login)."""
    request = getattr(frappe.local, "request", None)
    if request is None or request.method not in ("GET", "HEAD"):
        return
    path = (request.path or "").strip("/")
    # skip empty, reserved sections, and anything with a file extension
    if not path or path.split("/", 1)[0] in _SPA_REDIRECT_SKIP or "." in path:
        return

    location = None
    code = 301
    if path in SPA_REDIRECT_ROUTES:
        location = f"/gbs/{SPA_REDIRECT_ROUTES[path]}"
        if path in ("login", "update-password", "unsubscribe"):
            code = 302
        if request.query_string:
            location += "?" + frappe.safe_decode(request.query_string)
    elif path == "blog" or path.startswith("blog/"):
        # Frappe's blog pages render on the branded SPA instead
        from urllib.parse import quote

        if path == "blog":
            location = "/gbs/blog"
        else:
            post = frappe.db.get_value(
                "Blog Post", {"route": path, "published": 1}, "name"
            )
            if post:
                location = f"/gbs/blog/post?name={quote(post)}"
            else:
                category = frappe.db.get_value(
                    "Blog Category", {"route": path}, "name"
                )
                if category:
                    location = f"/gbs/blog?category={quote(category)}"
    elif path.startswith("newsletters/"):
        # published newsletters render on the branded SPA page instead
        # of Frappe's plain web view (302: publish state can change)
        from urllib.parse import quote

        newsletter = frappe.db.get_value(
            "Newsletter", {"route": path, "published": 1}, "name"
        )
        if newsletter:
            location = f"/gbs/newsletter?name={quote(newsletter)}"
            code = 302
    else:
        # webshop item/category routes live at arbitrary slugs
        location = _webshop_route_target(path)

    if not location:
        return
    from werkzeug.exceptions import HTTPException
    from werkzeug.utils import redirect

    raise HTTPException(response=redirect(location, code=code))
