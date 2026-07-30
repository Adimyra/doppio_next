"use client";

import NextLink from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useMemo } from "react";

/* ------------------------------------------------------------------ */
/* Two-language support: English (en, default) and Hindi-mix (hi).     */
/* The language lives in the FIRST url segment (/gbs/en/..., /gbs/hi/) */
/* — every page is exported twice by app/[lang]. The Link wrapper      */
/* below prefixes internal hrefs, so components keep writing "/shop".  */
/* ------------------------------------------------------------------ */

export type Lang = "en" | "hi";
export const LANGS: Lang[] = ["en", "hi"];
export const DEFAULT_LANG: Lang = "en";

const DICT = {
  /* navbar + footer */
  "nav.home": { en: "Home", hi: "होम" },
  "nav.shop": { en: "Shop", hi: "शॉप" },
  "nav.about": { en: "About", hi: "हमारे बारे में" },
  "nav.contact": { en: "Contact", hi: "संपर्क करें" },
  "nav.login": { en: "Log in", hi: "लॉगिन" },
  "nav.signup": { en: "Sign up", hi: "खाता बनाएँ" },
  "nav.cart": { en: "Cart", hi: "टोकरी" },
  "footer.links": { en: "Links", hi: "लिंक" },
  "footer.touch": { en: "Get in touch", hi: "संपर्क करें" },

  /* homepage */
  "home.promise1.title": { en: "Authentic Granths", hi: "प्रामाणिक ग्रंथ" },
  "home.promise1.text": {
    en: "Original Gita Press editions",
    hi: "मूल गीता प्रेस संस्करण",
  },
  "home.promise2.title": { en: "Doorstep Delivery", hi: "घर तक डिलीवरी" },
  "home.promise2.text": {
    en: "Safely shipped across India",
    hi: "पूरे भारत में सुरक्षित डिलीवरी",
  },
  "home.promise3.title": { en: "Seva Bhaav", hi: "सेवा भाव" },
  "home.promise3.text": {
    en: "Ask us anything, anytime",
    hi: "कभी भी, कुछ भी पूछें",
  },
  "home.categories": { en: "Book Categories", hi: "पुस्तक श्रेणियाँ" },
  "home.categories.sub": {
    en: "Browse the collection by category.",
    hi: "श्रेणी के अनुसार संग्रह देखें।",
  },
  "home.allbooks": { en: "All books", hi: "सभी पुस्तकें" },
  "home.latest": { en: "New Arrivals", hi: "नई पुस्तकें" },
  "home.latest.sub": {
    en: "The latest additions to the shop.",
    hi: "शॉप में हाल में जुड़ी पुस्तकें।",
  },
  "home.viewall": { en: "View all", hi: "सभी देखें" },
  "home.loadmore": { en: "Load more", hi: "और देखें" },
  "deal.title": { en: "Deal of the Day", hi: "आज का ऑफर" },
  "deal.sub": {
    en: "Grab it before the clock runs out.",
    hi: "समय समाप्त होने से पहले ऑर्डर करें।",
  },
  "deal.days": { en: "Days", hi: "दिन" },
  "deal.hours": { en: "Hrs", hi: "घंटे" },
  "deal.mins": { en: "Min", hi: "मिनट" },
  "deal.secs": { en: "Sec", hi: "सेकंड" },
  "deal.ended": { en: "Deal ended", hi: "ऑफर समाप्त" },
  "deal.floating.teaser": { en: "Today's Deal!", hi: "आज का ऑफर!" },
  "deal.floating.collapse": { en: "Collapse", hi: "संक्षिप्त करें" },
  "deal.floating.expand": { en: "Expand", hi: "विस्तृत करें" },
  "home.cta.title": {
    en: "Looking for a specific granth?",
    hi: "कोई विशेष ग्रंथ खोज रहे हैं?",
  },
  "home.cta.text": {
    en: "Tell us which granth you need — we will find it, pack it with care and ship it to your home.",
    hi: "हमें बताइए कौन-सा ग्रंथ चाहिए — हम उसे खोजकर, सावधानी से पैक कर आपके घर भेजेंगे।",
  },
  "home.cta.button": { en: "Contact us", hi: "संपर्क करें" },
  "home.book": { en: "book", hi: "पुस्तक" },
  "home.books": { en: "books", hi: "पुस्तकें" },

  /* slideshow */
  "slide.featured": { en: "Gita Book Shop · Featured", hi: "गीता बुक शॉप · विशेष" },
  "slide.point1": {
    en: "Authentic Gita Press editions",
    hi: "प्रामाणिक गीता प्रेस संस्करण",
  },
  "slide.point2": {
    en: "Delivery across India — carefully packed",
    hi: "पूरे भारत में डिलीवरी — सुरक्षित पैकिंग",
  },
  "slide.point3": {
    en: "UPI, Cash on Delivery & card payments",
    hi: "UPI, कैश ऑन डिलीवरी और कार्ड भुगतान",
  },
  "slide.order": { en: "Order now", hi: "अभी ऑर्डर करें" },
  "slide.browse": { en: "Browse all books", hi: "सभी पुस्तकें देखें" },
  "slide.contact": { en: "Contact us", hi: "संपर्क करें" },
  "slide.of": { en: "of", hi: "में से" },
  "slide.slide": { en: "Slide", hi: "स्लाइड" },
  "slide.confirm": {
    en: "We confirm every order personally",
    hi: "हर ऑर्डर की पुष्टि हम व्यक्तिगत रूप से करते हैं",
  },
  "slide.fallback.title": {
    en: "A Sacred Collection of Spiritual Books",
    hi: "आध्यात्मिक पुस्तकों का पावन संग्रह",
  },
  "slide.fallback.text": {
    en: "Gita, Puran, Ramayan and karmkand granths — authentic editions, delivered to your door.",
    hi: "गीता, पुराण, रामायण और कर्मकांड ग्रंथ — प्रामाणिक संस्करण, आपके द्वार तक।",
  },

  /* shop page */
  "shop.title": { en: "All Books", hi: "सभी पुस्तकें" },
  "shop.loading": { en: "Loading the collection...", hi: "संग्रह लोड हो रहा है..." },
  "shop.inshop": { en: "in the shop", hi: "शॉप में" },
  "shop.in": { en: "in", hi: "—" },
  "shop.search": { en: "Search books...", hi: "पुस्तक खोजें..." },
  "shop.filters": { en: "Filters", hi: "फ़िल्टर" },
  "shop.clearall": { en: "Clear all", hi: "सभी हटाएँ" },
  "shop.categories": { en: "Categories", hi: "श्रेणियाँ" },
  "shop.price": { en: "Price", hi: "मूल्य" },
  "shop.applyprice": { en: "Apply price", hi: "मूल्य लागू करें" },
  "shop.allbooks": { en: "All books", hi: "सभी पुस्तकें" },
  "shop.loadmore": { en: "Load more", hi: "और देखें" },
  "shop.left": { en: "left", hi: "शेष" },
  "shop.empty.title": { en: "No books found", hi: "कोई पुस्तक नहीं मिली" },
  "shop.empty.text": {
    en: "No books match this filter — try another category or search.",
    hi: "इस फ़िल्टर में कोई पुस्तक नहीं — कोई और श्रेणी या खोज आज़माएँ।",
  },
  "shop.clearfilters": { en: "Clear filters", hi: "फ़िल्टर हटाएँ" },
  "shop.sort.new": { en: "Newest first", hi: "नई पहले" },
  "shop.sort.name": { en: "Name A–Z", hi: "नाम A–Z" },
  "shop.sort.price_asc": { en: "Price: low to high", hi: "मूल्य: कम से अधिक" },
  "shop.sort.price_desc": { en: "Price: high to low", hi: "मूल्य: अधिक से कम" },

  /* product */
  "product.code": { en: "Code", hi: "कोड" },
  "product.addtocart": { en: "Add to Cart", hi: "टोकरी में डालें" },
  "product.incart": { en: "in cart", hi: "टोकरी में" },
  "product.gotocart": { en: "Go to Cart", hi: "टोकरी देखें" },
  "product.priceonrequest": { en: "Price on request", hi: "मूल्य हेतु संपर्क करें" },
  "product.enquire": { en: "Order / Enquire", hi: "ऑर्डर / पूछताछ" },
  "product.viewdetails": { en: "View full details", hi: "पूरा विवरण देखें" },
  "product.keepbrowsing": { en: "Keep browsing", hi: "और देखें" },
  "share.share": { en: "Share", hi: "साझा करें" },
  "share.copylink": { en: "Copy link", hi: "लिंक कॉपी करें" },
  "share.copied": { en: "Link copied!", hi: "लिंक कॉपी हो गया!" },
  "share.copyfail": {
    en: "Could not copy the link",
    hi: "लिंक कॉपी नहीं हो सका",
  },
  "product.about": { en: "About this book", hi: "पुस्तक विवरण" },
  "product.related": {
    en: "More books in this category",
    hi: "इसी श्रेणी की और पुस्तकें",
  },
  "product.shipnote": {
    en: "Carefully packed and shipped across India.",
    hi: "सावधानी से पैक होकर पूरे भारत में डिलीवरी।",
  },
  "products.loginrequired.title": {
    en: "Log in to view our books",
    hi: "पुस्तकें देखने के लिए लॉग इन करें",
  },
  "products.loginrequired.text": {
    en: "Please log in or create a free account to browse the catalog.",
    hi: "कैटलॉग देखने के लिए कृपया लॉग इन करें या एक निःशुल्क खाता बनाएं।",
  },
  "product.outofstock": { en: "Out of stock", hi: "स्टॉक में नहीं है" },
  "product.instock": { en: "In stock", hi: "स्टॉक में उपलब्ध" },
  "product.stockqty": {
    en: "{0} left in stock",
    hi: "स्टॉक में {0} बचे हैं",
  },
  "product.contactus": { en: "Contact us", hi: "संपर्क करें" },
  "product.attachments": { en: "Downloads", hi: "डाउनलोड" },
  "product.reviews": { en: "Reviews & Ratings", hi: "समीक्षाएं और रेटिंग" },
  "product.writereview": { en: "Write a review", hi: "समीक्षा लिखें" },
  "product.noreviews": {
    en: "No reviews yet — be the first to review this book.",
    hi: "अभी तक कोई समीक्षा नहीं — इस पुस्तक की समीक्षा करने वाले पहले व्यक्ति बनें।",
  },
  "product.reviewloginfirst": {
    en: "Please log in to write a review.",
    hi: "समीक्षा लिखने के लिए कृपया लॉग इन करें।",
  },
  "product.reviewtitle": { en: "Title", hi: "शीर्षक" },
  "product.reviewcomment": { en: "Your review", hi: "आपकी समीक्षा" },
  "product.submitreview": { en: "Submit review", hi: "समीक्षा सबमिट करें" },
  "product.reviewthanks": {
    en: "Thanks for your review!",
    hi: "आपकी समीक्षा के लिए धन्यवाद!",
  },

  /* wishlist */
  "nav.wishlist": { en: "Wishlist", hi: "पसंदीदा" },
  "wishlist.title": { en: "Your Wishlist", hi: "आपकी पसंदीदा सूची" },
  "wishlist.empty": {
    en: "Your wishlist is empty.",
    hi: "आपकी पसंदीदा सूची खाली है।",
  },
  "wishlist.add": { en: "Add to wishlist", hi: "पसंदीदा में जोड़ें" },
  "wishlist.remove": { en: "Remove from wishlist", hi: "पसंदीदा से हटाएं" },
  "wishlist.loginfirst": {
    en: "Please log in to use your wishlist.",
    hi: "पसंदीदा सूची उपयोग करने के लिए कृपया लॉग इन करें।",
  },
  "wishlist.error": {
    en: "Could not update your wishlist",
    hi: "पसंदीदा सूची अपडेट नहीं हो सकी",
  },

  /* cart + checkout */
  "cart.title": { en: "Your Cart", hi: "आपकी टोकरी" },
  "cart.empty": { en: "Your cart is empty", hi: "आपकी टोकरी खाली है" },
  "cart.inyourcart": { en: "in your cart", hi: "आपकी टोकरी में" },
  "cart.continue": { en: "Continue shopping", hi: "खरीदारी जारी रखें" },
  "cart.emptycart": { en: "Empty cart", hi: "टोकरी खाली करें" },
  "cart.summary": { en: "Order Summary", hi: "ऑर्डर सारांश" },
  "cart.subtotal": { en: "Subtotal", hi: "उप-योग" },
  "cart.shipping": { en: "Shipping & taxes", hi: "शिपिंग और कर" },
  "cart.atconfirm": { en: "At confirmation", hi: "पुष्टि के समय" },
  "cart.total": { en: "Total", hi: "कुल" },
  "cart.couponplaceholder": { en: "Coupon code", hi: "कूपन कोड" },
  "cart.couponapply": { en: "Apply", hi: "लागू करें" },
  "cart.couponapplied": { en: "Coupon applied", hi: "कूपन लागू हो गया" },
  "cart.couponinvalid": {
    en: "Could not apply that coupon",
    hi: "यह कूपन लागू नहीं हो सका",
  },
  "cart.couponremove": { en: "Remove coupon", hi: "कूपन हटाएं" },
  "cart.coupondiscount": { en: "Coupon discount", hi: "कूपन छूट" },
  "cart.checkout": { en: "Proceed to Checkout", hi: "चेकआउट करें" },
  "cart.each": { en: "each", hi: "प्रति" },
  "cart.emptytitle": { en: "Cart is empty", hi: "टोकरी खाली है" },
  "cart.emptytext": {
    en: "Browse the collection and add some granths — they will wait for you here.",
    hi: "संग्रह देखें और ग्रंथ जोड़ें — वे यहाँ आपका इंतज़ार करेंगे।",
  },
  "cart.browse": { en: "Browse books", hi: "पुस्तकें देखें" },
  "checkout.title": { en: "Checkout", hi: "चेकआउट" },
  "checkout.shipping": { en: "Shipping", hi: "शिपिंग" },
  "checkout.subtitle": {
    en: "Fill in your delivery details — we confirm every order personally.",
    hi: "अपना डिलीवरी विवरण भरें — हर ऑर्डर की पुष्टि हम व्यक्तिगत रूप से करते हैं।",
  },
  "checkout.delivery": { en: "Delivery details", hi: "डिलीवरी विवरण" },
  "checkout.fullname": { en: "Full name *", hi: "पूरा नाम *" },
  "checkout.phone": { en: "Phone *", hi: "फ़ोन *" },
  "checkout.email": { en: "Email *", hi: "ईमेल *" },
  "checkout.deliveryaddress": { en: "Delivery address *", hi: "डिलीवरी पता *" },
  "checkout.addnewaddress": { en: "Add new address", hi: "नया पता जोड़ें" },
  "checkout.address1": { en: "Address line 1 *", hi: "पता पंक्ति 1 *" },
  "checkout.address2": { en: "Address line 2", hi: "पता पंक्ति 2" },
  "checkout.city": { en: "City *", hi: "शहर *" },
  "checkout.state": { en: "State *", hi: "राज्य *" },
  "checkout.selectstate": { en: "Select state...", hi: "राज्य चुनें..." },
  "checkout.pincode": { en: "PIN code *", hi: "पिन कोड *" },
  "checkout.ordernote": {
    en: "Order note (optional)",
    hi: "ऑर्डर नोट (वैकल्पिक)",
  },
  "checkout.paymethod": { en: "Payment method *", hi: "भुगतान विधि *" },
  "checkout.scanpay": {
    en: "Scan & pay via UPI",
    hi: "UPI से स्कैन कर भुगतान करें",
  },
  "checkout.viewqr": { en: "View QR", hi: "QR देखें" },
  "checkout.confirmpay": {
    en: "Confirm your payment",
    hi: "अपने भुगतान की पुष्टि करें",
  },
  "checkout.screenshot": {
    en: "Payment screenshot *",
    hi: "भुगतान का स्क्रीनशॉट *",
  },
  "checkout.uploading": { en: "Uploading...", hi: "अपलोड हो रहा है..." },
  "checkout.attached": {
    en: "Screenshot attached",
    hi: "स्क्रीनशॉट संलग्न है",
  },
  "checkout.proofrequired": {
    en: "Required to place the order.",
    hi: "ऑर्डर करने के लिए आवश्यक।",
  },
  "checkout.utr": {
    en: "UTR / Transaction number (optional)",
    hi: "UTR / लेन-देन संख्या (वैकल्पिक)",
  },
  "checkout.note": {
    en: "We confirm every order personally before payment.",
    hi: "भुगतान से पहले हर ऑर्डर की पुष्टि हम व्यक्तिगत रूप से करते हैं।",
  },
  "checkout.yourorder": { en: "Your order", hi: "आपका ऑर्डर" },
  "checkout.item": { en: "item", hi: "वस्तु" },
  "checkout.items": { en: "items", hi: "वस्तुएँ" },
  "checkout.place": { en: "Place Order", hi: "ऑर्डर करें" },
  "checkout.placing": { en: "Placing order...", hi: "ऑर्डर हो रहा है..." },
  "checkout.taxnote.taxonly": {
    en: "Taxes (if any) are added when we confirm the order.",
    hi: "कर (यदि लागू हों) ऑर्डर की पुष्टि के समय जोड़े जाते हैं।",
  },
  "checkout.taxnote.both": {
    en: "Shipping & taxes are added when we confirm the order.",
    hi: "शिपिंग और कर ऑर्डर की पुष्टि के समय जोड़े जाते हैं।",
  },
  "checkout.nothing": {
    en: "Nothing to check out yet.",
    hi: "चेकआउट के लिए अभी कुछ नहीं है।",
  },
  "checkout.scanpaytitle": {
    en: "Scan & Pay",
    hi: "स्कैन करें और भुगतान करें",
  },
  "checkout.scandesc": {
    en: "Scan the QR with any UPI app, or pay to the UPI ID below.",
    hi: "किसी भी UPI ऐप से QR स्कैन करें, या नीचे दी गई UPI ID पर भुगतान करें।",
  },
  "checkout.scannote": {
    en: "Mention your name in the payment note, then come back and upload the payment screenshot below.",
    hi: "भुगतान नोट में अपना नाम लिखें, फिर वापस आकर नीचे भुगतान का स्क्रीनशॉट अपलोड करें।",
  },
  "checkout.done": { en: "Done, I've paid", hi: "हो गया, मैंने भुगतान कर दिया" },
  "checkout.collapse": {
    en: "Tap to collapse",
    hi: "बंद करने के लिए टैप करें",
  },
  "checkout.toast.uploaded": {
    en: "Screenshot uploaded",
    hi: "स्क्रीनशॉट अपलोड हो गया",
  },
  "checkout.toast.uploadfail": {
    en: "Could not upload the screenshot, please try again",
    hi: "स्क्रीनशॉट अपलोड नहीं हो सका, कृपया पुनः प्रयास करें",
  },
  "checkout.toast.selectmethod": {
    en: "Please select a payment method",
    hi: "कृपया एक भुगतान विधि चुनें",
  },
  "checkout.toast.needshot": {
    en: "Please upload a screenshot of the UPI payment",
    hi: "कृपया UPI भुगतान का स्क्रीनशॉट अपलोड करें",
  },
  "checkout.toast.confirmfail": {
    en: "Payment received but confirmation failed — we will verify it manually.",
    hi: "भुगतान प्राप्त हुआ पर पुष्टि नहीं हो सकी — हम इसे स्वयं सत्यापित करेंगे।",
  },
  "checkout.toast.cancelled": {
    en: "Payment cancelled — order {0} was saved. Try again or pick another payment method.",
    hi: "भुगतान रद्द हुआ — ऑर्डर {0} सुरक्षित है। पुनः प्रयास करें या कोई और भुगतान विधि चुनें।",
  },
  "checkout.toast.fail": {
    en: "Could not place the order — please try again.",
    hi: "ऑर्डर नहीं हो सका — कृपया पुनः प्रयास करें।",
  },
  "checkout.login.title": { en: "Log in to continue", hi: "लॉगिन करें" },
  "checkout.login.saved": {
    en: "saved — login and return straight to checkout.",
    hi: "सुरक्षित — लॉगिन करें और सीधे चेकआउट पर लौटें।",
  },
  "checkout.login.continue": {
    en: "Log in & continue",
    hi: "लॉगिन करें और आगे बढ़ें",
  },
  "checkout.login.back": { en: "← Back to cart", hi: "← टोकरी पर वापस" },
  "checkout.success.title": {
    en: "Thank you! Order placed.",
    hi: "धन्यवाद! आपका ऑर्डर हो गया।",
  },
  "checkout.success.text": {
    en: "Your order has been received — we will call or email you shortly to confirm payment and delivery.",
    hi: "आपका ऑर्डर मिल गया है — भुगतान और डिलीवरी की पुष्टि के लिए हम शीघ्र ही आपको कॉल या ईमेल करेंगे।",
  },
  "checkout.success.paid": {
    en: "Payment received via Razorpay",
    hi: "Razorpay से भुगतान प्राप्त हुआ",
  },
  "checkout.success.pending": {
    en: "Payment not completed — your order is saved; we will contact you to complete it.",
    hi: "भुगतान पूरा नहीं हुआ — आपका ऑर्डर सुरक्षित है; इसे पूरा करने के लिए हम आपसे संपर्क करेंगे।",
  },
  "checkout.success.number": { en: "Order number", hi: "ऑर्डर संख्या" },
  "checkout.success.delivery": {
    en: "Expected delivery by",
    hi: "अनुमानित डिलीवरी",
  },
  "checkout.success.total": {
    en: "Total (incl. shipping {0})",
    hi: "कुल (शिपिंग {0} सहित)",
  },
  "checkout.success.paynow": {
    en: "Pay now via UPI",
    hi: "अभी UPI से भुगतान करें",
  },
  "checkout.success.paynote": {
    en: "Add your order number {0} in the payment note.",
    hi: "भुगतान नोट में अपनी ऑर्डर संख्या {0} लिखें।",
  },
  "checkout.success.vieworder": { en: "View Order", hi: "ऑर्डर देखें" },

  /* order detail */
  "order.back": { en: "Back to My Account", hi: "मेरे खाते पर वापस" },
  "order.placedon": {
    en: "Placed on {0}",
    hi: "{0} को ऑर्डर किया गया",
  },
  "order.items": { en: "Items", hi: "वस्तुएँ" },
  "order.address": { en: "Delivery Address", hi: "डिलीवरी पता" },
  "order.tracking": { en: "Shipment Tracking", hi: "शिपमेंट ट्रैकिंग" },
  "order.track": { en: "Track shipment", hi: "शिपमेंट ट्रैक करें" },
  "order.delivery": { en: "Delivery", hi: "डिलीवरी" },
  "order.delivered": { en: "Delivered {0}", hi: "{0} को डिलीवर हुआ" },
  "order.expected": { en: "Expected delivery", hi: "अनुमानित डिलीवरी" },
  "order.customer": { en: "Customer", hi: "ग्राहक" },
  "order.payment": { en: "Payment", hi: "भुगतान" },
  "order.pending": { en: "Pending", hi: "लंबित" },
  "order.ref": { en: "Ref:", hi: "संदर्भ:" },
  "order.viewproof": {
    en: "View payment screenshot",
    hi: "भुगतान का स्क्रीनशॉट देखें",
  },
  "order.documents": { en: "Documents", hi: "दस्तावेज़" },
  "order.downloadorder": {
    en: "Download Order (PDF)",
    hi: "ऑर्डर डाउनलोड करें (PDF)",
  },
  "order.downloadinvoice": {
    en: "Download Invoice (PDF)",
    hi: "इनवॉइस डाउनलोड करें (PDF)",
  },
  "order.invoicenote": {
    en: "The invoice will be available here once the order is billed.",
    hi: "ऑर्डर का बिल बनते ही इनवॉइस यहाँ उपलब्ध होगा।",
  },
  "order.notfound": { en: "Order not found", hi: "ऑर्डर नहीं मिला" },
  "order.notfoundtext": {
    en: "This order does not exist or does not belong to your account.",
    hi: "यह ऑर्डर मौजूद नहीं है या आपके खाते का नहीं है।",
  },

  /* my account */
  "account.title": { en: "My Account", hi: "मेरा खाता" },
  "account.subtitle": {
    en: "Your profile and everything connected to your account.",
    hi: "आपकी प्रोफ़ाइल और आपके खाते से जुड़ी सभी जानकारी।",
  },
  "account.profile": { en: "Profile", hi: "प्रोफ़ाइल" },
  "account.editprofile": { en: "Edit profile", hi: "प्रोफ़ाइल संपादित करें" },
  "account.firstname": { en: "First name", hi: "पहला नाम" },
  "account.lastname": { en: "Last name", hi: "उपनाम" },
  "account.email": { en: "Email", hi: "ईमेल" },
  "account.mobile": { en: "Mobile number", hi: "मोबाइल नंबर" },
  "account.phone": { en: "Phone", hi: "फ़ोन" },
  "account.phoneph": {
    en: "Landline / alternate",
    hi: "लैंडलाइन / वैकल्पिक",
  },
  "account.username": { en: "Username", hi: "यूज़रनेम" },
  "account.usernamehint": {
    en: "3-30 characters — lowercase letters, numbers, dots or underscores.",
    hi: "3-30 अक्षर — छोटे अक्षर, अंक, डॉट या अंडरस्कोर।",
  },
  "account.usernameavailable": {
    en: "Username is available",
    hi: "यूज़रनेम उपलब्ध है",
  },
  "account.usernametaken": {
    en: "This username is already taken",
    hi: "यह यूज़रनेम पहले से लिया जा चुका है",
  },
  "account.usernamechecking": {
    en: "Checking availability...",
    hi: "उपलब्धता जाँची जा रही है...",
  },
  "account.changephoto": { en: "Change photo", hi: "फ़ोटो बदलें" },
  "account.toast.photoupdated": {
    en: "Profile photo updated",
    hi: "प्रोफ़ाइल फ़ोटो अपडेट हो गई",
  },
  "account.toast.photofail": {
    en: "Could not update the photo",
    hi: "फ़ोटो अपडेट नहीं हो सकी",
  },
  "account.phototoobig": {
    en: "Image must be smaller than 2 MB",
    hi: "छवि 2 MB से छोटी होनी चाहिए",
  },
  "account.deskaccess": { en: "Desk access", hi: "डेस्क एक्सेस" },
  "account.deskyes": { en: "Yes (System User)", hi: "हाँ (सिस्टम यूज़र)" },
  "account.deskno": { en: "No", hi: "नहीं" },
  "account.save": { en: "Save changes", hi: "बदलाव सहेजें" },
  "account.saving": { en: "Saving...", hi: "सहेजा जा रहा है..." },
  "account.wantleave": { en: "Want to leave?", hi: "खाता हटाना चाहते हैं?" },
  "account.requestdeletion": {
    en: "Request account deletion",
    hi: "खाता हटाने का अनुरोध करें",
  },
  "account.addresses": { en: "Addresses", hi: "पते" },
  "account.addresses.sub": {
    en: "Your saved delivery addresses",
    hi: "आपके सहेजे हुए डिलीवरी पते",
  },
  "account.default": { en: "Default", hi: "डिफ़ॉल्ट" },
  "account.setdefault": { en: "Set as default", hi: "डिफ़ॉल्ट बनाएँ" },
  "account.edit": { en: "Edit", hi: "संपादित करें" },
  "account.remove": { en: "Remove", hi: "हटाएँ" },
  "account.noaddresses": {
    en: "No saved addresses yet.",
    hi: "अभी कोई पता सहेजा नहीं गया है।",
  },
  "account.makedefault": {
    en: "Make this my default address",
    hi: "इसे मेरा डिफ़ॉल्ट पता बनाएँ",
  },
  "account.addaddress": { en: "Add address", hi: "पता जोड़ें" },
  "account.raiseissue": { en: "Raise issue", hi: "समस्या दर्ज करें" },
  "account.subject": { en: "Subject", hi: "विषय" },
  "account.subjectph": {
    en: "Short summary of the problem",
    hi: "समस्या का संक्षिप्त विवरण",
  },
  "account.description": { en: "Description", hi: "विवरण" },
  "account.descriptionph": {
    en: "What happened? What did you expect?",
    hi: "क्या हुआ? आपको क्या अपेक्षित था?",
  },
  "account.submit": { en: "Submit", hi: "सबमिट करें" },
  "account.submitting": { en: "Submitting...", hi: "सबमिट हो रहा है..." },
  "account.id": { en: "ID", hi: "ID" },
  "account.tabletitle": { en: "Title", hi: "शीर्षक" },
  "account.date": { en: "Date", hi: "दिनांक" },
  "account.status": { en: "Status", hi: "स्थिति" },
  "account.nothing": { en: "Nothing here yet.", hi: "यहाँ अभी कुछ नहीं है।" },
  "account.recent": { en: "Your recent {0}", hi: "आपके हाल के {0}" },
  "account.toast.profileupdated": {
    en: "Profile updated",
    hi: "प्रोफ़ाइल अपडेट हो गई",
  },
  "account.toast.profilefail": {
    en: "Could not update profile",
    hi: "प्रोफ़ाइल अपडेट नहीं हो सकी",
  },
  "account.toast.defaultupdated": {
    en: "Default address updated",
    hi: "डिफ़ॉल्ट पता अपडेट हो गया",
  },
  "account.toast.defaultfail": {
    en: "Could not update the default address",
    hi: "डिफ़ॉल्ट पता अपडेट नहीं हो सका",
  },
  "account.toast.removed": { en: "Address removed", hi: "पता हटा दिया गया" },
  "account.toast.removefail": {
    en: "Could not remove the address",
    hi: "पता हटाया नहीं जा सका",
  },
  "account.toast.addrupdated": {
    en: "Address updated",
    hi: "पता अपडेट हो गया",
  },
  "account.toast.addradded": { en: "Address added", hi: "पता जुड़ गया" },
  "account.toast.addrfail": {
    en: "Could not save the address",
    hi: "पता सहेजा नहीं जा सका",
  },
  "account.toast.issueraised": {
    en: "Issue raised — our team will get back to you",
    hi: "समस्या दर्ज हो गई — हमारी टीम शीघ्र आपसे संपर्क करेगी",
  },
  "account.toast.issuefail": {
    en: "Could not raise the issue",
    hi: "समस्या दर्ज नहीं हो सकी",
  },

  /* login / signup / forgot */
  "login.welcome": { en: "Welcome", hi: "आपका पुनः" },
  "login.accent": { en: "back.", hi: "स्वागत है।" },
  "login.description": {
    en: "Sign in to track your orders, download invoices, raise support requests and manage your account.",
    hi: "अपने ऑर्डर ट्रैक करने, इनवॉइस डाउनलोड करने, सहायता अनुरोध करने और खाता प्रबंधित करने के लिए साइन इन करें।",
  },
  "login.title": {
    en: "Login to Your Account",
    hi: "अपने खाते में लॉगिन करें",
  },
  "login.subtitle": {
    en: "Enter your credentials to access your account",
    hi: "खाते में प्रवेश के लिए अपना विवरण दर्ज करें",
  },
  "login.signup.title": { en: "Create Your Account", hi: "अपना खाता बनाएँ" },
  "login.signup.subtitle": {
    en: "Join us — it only takes a minute",
    hi: "हमसे जुड़ें — बस एक मिनट लगेगा",
  },
  "login.forgot.title": { en: "Forgot Your Password?", hi: "पासवर्ड भूल गए?" },
  "login.forgot.subtitle": {
    en: "We'll email you a link to reset it",
    hi: "हम आपको रीसेट लिंक ईमेल करेंगे",
  },
  "login.email": { en: "Email address", hi: "ईमेल पता" },
  "login.emailusername": {
    en: "Email or username",
    hi: "ईमेल या यूज़रनेम",
  },
  "login.emailmobile": {
    en: "Email or mobile number",
    hi: "ईमेल या मोबाइल नंबर",
  },
  "login.emailall": {
    en: "Email, username or mobile number",
    hi: "ईमेल, यूज़रनेम या मोबाइल नंबर",
  },
  "login.password": { en: "Password", hi: "पासवर्ड" },
  "login.passwordph": {
    en: "Enter your password",
    hi: "अपना पासवर्ड दर्ज करें",
  },
  "login.forgotlink": { en: "Forgot password?", hi: "पासवर्ड भूल गए?" },
  "login.login": { en: "Login", hi: "लॉगिन" },
  "login.loggingin": { en: "Logging in...", hi: "लॉगिन हो रहा है..." },
  "login.loggedin": { en: "Logged in", hi: "लॉगिन हो गया" },
  "login.invalid": { en: "Invalid credentials", hi: "ग़लत ईमेल या पासवर्ड" },
  "login.signup": { en: "Sign Up", hi: "साइन अप" },
  "login.createaccount": { en: "Create Account", hi: "खाता बनाएँ" },
  "login.creating": { en: "Creating account...", hi: "खाता बन रहा है..." },
  "login.create": { en: "Create an account", hi: "खाता बनाएँ" },
  "login.or": { en: "or", hi: "या" },
  "login.orcontinue": { en: "or continue with", hi: "या इनसे जारी रखें" },
  "login.with": { en: "Login with {0}", hi: "{0} से लॉगिन करें" },
  "login.continuewith": { en: "Continue with {0}", hi: "{0} से जारी रखें" },
  "login.sendreset": { en: "Send reset link", hi: "रीसेट लिंक भेजें" },
  "login.sending": { en: "Sending link...", hi: "लिंक भेजा जा रहा है..." },
  "login.resetsent": {
    en: "Reset link sent — check your email",
    hi: "रीसेट लिंक भेज दिया गया — अपना ईमेल देखें",
  },
  "login.resetfail": {
    en: "Could not send the reset link",
    hi: "रीसेट लिंक नहीं भेजा जा सका",
  },
  "login.sent.pre": { en: "We've sent a password reset link to", hi: "हमने" },
  "login.sent.post": {
    en: ". Open it to set a new password.",
    hi: " पर पासवर्ड रीसेट लिंक भेज दिया है। नया पासवर्ड सेट करने के लिए उसे खोलें।",
  },
  "login.backtologin": { en: "Back to login", hi: "लॉगिन पर वापस" },
  "login.agree": { en: "I agree to the", hi: "मैं सहमत हूँ:" },
  "login.terms": { en: "Terms & Conditions", hi: "नियम व शर्तें" },
  "login.terms.none": {
    en: "No terms have been published yet.",
    hi: "अभी कोई नियम प्रकाशित नहीं हुए हैं।",
  },
  "login.terms.required": {
    en: "Please accept the Terms & Conditions to continue",
    hi: "आगे बढ़ने के लिए कृपया नियम व शर्तें स्वीकार करें",
  },
  "login.verifynote": {
    en: "We'll email you a link to verify your account and set a password.",
    hi: "हम आपको खाता सत्यापित करने और पासवर्ड सेट करने का लिंक ईमेल करेंगे।",
  },
  "login.signupfail": { en: "Sign up failed", hi: "साइन अप नहीं हो सका" },
  "login.regsent": {
    en: "Registration request sent. Check your email.",
    hi: "पंजीकरण अनुरोध भेज दिया गया। अपना ईमेल देखें।",
  },
  "auth.perk1": { en: "Secure & Reliable", hi: "सुरक्षित और भरोसेमंद" },
  "auth.perk2": {
    en: "Lightning Fast Experience",
    hi: "अत्यंत तेज़ अनुभव",
  },
  "auth.perk3": { en: "Realtime ERP Data", hi: "रियलटाइम ERP डेटा" },

  /* header, user menu, newsletter, footer */
  "nav.menu": { en: "Menu", hi: "मेनू" },
  "nav.adminpanel": { en: "Admin Panel", hi: "एडमिन पैनल" },
  "nav.desk": { en: "Desk", hi: "डेस्क" },
  "nav.logout": { en: "Log out", hi: "लॉग आउट" },
  "newsletter.title": { en: "Stay in the loop", hi: "जुड़े रहें" },
  "newsletter.text": {
    en: "Product updates and offers — no spam.",
    hi: "नई पुस्तकों और ऑफ़र की सूचनाएँ — कोई स्पैम नहीं।",
  },
  "newsletter.subscribe": { en: "Subscribe", hi: "सब्सक्राइब करें" },
  "newsletter.subscribed": {
    en: "You're subscribed — no spam, promise!",
    hi: "आपकी सदस्यता सफल — कोई स्पैम नहीं!",
  },
  "newsletter.change": {
    en: "Use another email",
    hi: "दूसरा ईमेल उपयोग करें",
  },
  "nlarchive.title": { en: "Newsletter Archive", hi: "न्यूज़लेटर संग्रह" },
  "nlarchive.sub": {
    en: "Updates, new granths and festival offers we've shared with our subscribers.",
    hi: "हमारे सदस्यों के साथ साझा किए गए अपडेट, नए ग्रंथ और त्योहार ऑफ़र।",
  },
  "nlarchive.read": { en: "Read", hi: "पढ़ें" },
  "nlarchive.empty": {
    en: "No newsletters published yet.",
    hi: "अभी कोई न्यूज़लेटर प्रकाशित नहीं हुआ है।",
  },
  "blog.title": { en: "Blog", hi: "ब्लॉग" },
  "blog.sub": {
    en: "Articles, guides and updates from Gita Book Shop.",
    hi: "गीता बुक शॉप के लेख, मार्गदर्शन और अपडेट।",
  },
  "blog.all": { en: "All", hi: "सभी" },
  "blog.empty": {
    en: "No posts published yet.",
    hi: "अभी कोई पोस्ट प्रकाशित नहीं हुई है।",
  },
  "blog.minread": { en: "{0} min read", hi: "{0} मिनट में पढ़ें" },
  "blog.featured": { en: "Featured", hi: "विशेष" },
  "blog.back": { en: "All posts", hi: "सभी पोस्ट" },
  "blog.notfound": {
    en: "This post is not available.",
    hi: "यह पोस्ट उपलब्ध नहीं है।",
  },
  "blog.by": { en: "By {0}", hi: "{0} द्वारा" },
  "page.notfound": {
    en: "This page is not available.",
    hi: "यह पृष्ठ उपलब्ध नहीं है।",
  },
  "unsub.title": {
    en: "Unsubscribe from our emails",
    hi: "हमारे ईमेल से सदस्यता समाप्त करें",
  },
  "unsub.text": {
    en: "Choose which mailing lists {0} should leave.",
    hi: "चुनें कि {0} किन सूचियों से हटना चाहते हैं।",
  },
  "unsub.button": { en: "Unsubscribe", hi: "सदस्यता समाप्त करें" },
  "unsub.working": { en: "Unsubscribing...", hi: "हटाया जा रहा है..." },
  "unsub.done": {
    en: "You've been unsubscribed",
    hi: "आपकी सदस्यता समाप्त कर दी गई है",
  },
  "unsub.donetext": {
    en: "{0} will no longer receive these emails. You can subscribe again anytime from our website.",
    hi: "{0} को अब ये ईमेल नहीं मिलेंगे। आप कभी भी हमारी वेबसाइट से दोबारा सदस्यता ले सकते हैं।",
  },
  "unsub.invalid": {
    en: "This link is invalid or expired",
    hi: "यह लिंक अमान्य या समाप्त हो चुका है",
  },
  "unsub.invalidtext": {
    en: "Please use the unsubscribe link from a recent email, or contact us.",
    hi: "कृपया किसी हाल के ईमेल का अनसब्सक्राइब लिंक उपयोग करें, या हमसे संपर्क करें।",
  },
  "unsub.nogroups": {
    en: "This email is not subscribed to any list.",
    hi: "यह ईमेल किसी सूची में सदस्य नहीं है।",
  },
  "nlview.back": { en: "All newsletters", hi: "सभी न्यूज़लेटर" },
  "nlview.notfound": {
    en: "This newsletter is not available.",
    hi: "यह न्यूज़लेटर उपलब्ध नहीं है।",
  },
  "newsletter.thanks": {
    en: "Subscribed — thank you!",
    hi: "सब्सक्राइब हो गया — धन्यवाद!",
  },
  "newsletter.fail": {
    en: "Could not subscribe, please try again",
    hi: "सब्सक्राइब नहीं हो सका, कृपया पुनः प्रयास करें",
  },
  "footer.rights": { en: "All rights reserved.", hi: "सर्वाधिकार सुरक्षित।" },
  "logout.title": { en: "Log out?", hi: "लॉग आउट करें?" },
  "logout.text": {
    en: "You'll be signed out of your account on this device.",
    hi: "इस डिवाइस पर आप अपने खाते से साइन आउट हो जाएँगे।",
  },
  "logout.busy": { en: "Logging out...", hi: "लॉग आउट हो रहा है..." },

  /* search */
  "search.title": { en: "Search", hi: "खोजें" },
  "search.placeholder": { en: "Search this site...", hi: "इस साइट पर खोजें..." },
  "search.books": { en: "Books", hi: "पुस्तकें" },
  "search.pages": { en: "Pages", hi: "पेज" },
  "search.results": { en: "Results for “{0}”", hi: "“{0}” के लिए परिणाम" },
  "search.noresults": {
    en: "No results for “{0}”",
    hi: "“{0}” के लिए कोई परिणाम नहीं",
  },
  "search.tryagain": {
    en: "Try a different keyword, or reach out — we're happy to help you find what you need.",
    hi: "कोई और कीवर्ड आज़माएँ, या हमसे संपर्क करें — आपकी ज़रूरत की चीज़ खोजने में हमें खुशी होगी।",
  },
  "search.hint": {
    en: "Type a keyword above to search pages, blog posts and published content.",
    hi: "पेज, ब्लॉग पोस्ट और प्रकाशित सामग्री खोजने के लिए ऊपर कोई कीवर्ड लिखें।",
  },

  /* product not-found */
  "product.notfound": { en: "Book not found", hi: "पुस्तक नहीं मिली" },
  "product.notfoundtext": {
    en: "This book does not exist or is no longer available.",
    hi: "यह पुस्तक मौजूद नहीं है या अब उपलब्ध नहीं है।",
  },

  /* add-to-cart nudge */
  "cart.added": { en: "Added to cart!", hi: "टोकरी में जुड़ गई!" },
  "cart.addedtoast": {
    en: "{0} added to cart",
    hi: "{0} टोकरी में जुड़ गई",
  },
  "cart.nudgetext": {
    en: "Log in to save your cart — or continue as guest.",
    hi: "अपनी टोकरी सहेजने के लिए लॉगिन करें — या अतिथि के रूप में जारी रखें।",
  },
  "cart.loginsave": {
    en: "Log in & save my cart",
    hi: "लॉगिन करें और टोकरी सहेजें",
  },
  "cart.notnow": {
    en: "Not now — keep browsing",
    hi: "अभी नहीं — देखते रहें",
  },

  /* shop price filter */
  "shop.min": { en: "Min", hi: "न्यूनतम" },
  "shop.max": { en: "Max", hi: "अधिकतम" },
  "shop.to": { en: "to", hi: "से" },

  /* shared */
  "common.cancel": { en: "Cancel", hi: "रद्द करें" },
  "common.backhome": { en: "Back to home", hi: "होम पर वापस" },
} as const;

export type DictKey = keyof typeof DICT;

interface I18n {
  lang: Lang;
  t: (key: DictKey) => string;
  /** prefix an internal path with the current language */
  l: (path: string) => string;
}

const I18nContext = createContext<I18n>({
  lang: DEFAULT_LANG,
  t: (key) => DICT[key]?.[DEFAULT_LANG] ?? key,
  l: (path) => `/${DEFAULT_LANG}${path === "/" ? "" : path}`,
});

/** Language from the first url segment (after the /gbs basePath). */
export function langFromPathname(pathname: string | null): Lang {
  const seg = (pathname ?? "").split("/").filter(Boolean)[0];
  return seg === "hi" ? "hi" : "en";
}

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const lang = langFromPathname(pathname);

  // remember the choice — the /gbs root redirect sends returning
  // visitors straight to their language. Only persist when the URL
  // really carries a language segment, otherwise the root redirect
  // page would write "en" and shadow the site's default language.
  useEffect(() => {
    const seg = (pathname ?? "").split("/").filter(Boolean)[0];
    if (seg === "en" || seg === "hi") {
      localStorage.setItem("gbs-lang", seg);
    }
  }, [pathname]);

  const value = useMemo<I18n>(
    () => ({
      lang,
      t: (key) => DICT[key]?.[lang] ?? DICT[key]?.en ?? key,
      l: (path) => `/${lang}${path === "/" ? "" : path}`,
    }),
    [lang]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18n {
  return useContext(I18nContext);
}

/* ------------------------------------------------------------------ */
/* Locale-aware Link — drop-in replacement for next/link. Internal     */
/* hrefs get the /en|/hi prefix; external / hash / special paths and   */
/* already-prefixed hrefs pass through untouched.                      */
/* ------------------------------------------------------------------ */

function needsPrefix(href: string): boolean {
  if (!href.startsWith("/")) return false; // external, #hash, mailto
  const seg = href.split("/").filter(Boolean)[0];
  if (seg === "en" || seg === "hi") return false;
  // Frappe-served paths outside the SPA
  if (["app", "files", "assets", "api", "gbs"].includes(seg)) return false;
  return true;
}

export function Link({
  href,
  ...props
}: React.ComponentProps<typeof NextLink>) {
  const { l } = useI18n();
  const value = typeof href === "string" && needsPrefix(href) ? l(href) : href;
  return <NextLink href={value} {...props} />;
}

/** router.push/replace with the language prefix applied. */
export function useLangRouter() {
  const router = useRouter();
  const { l } = useI18n();
  return {
    push: (path: string) => router.push(needsPrefix(path) ? l(path) : path),
    replace: (path: string) =>
      router.replace(needsPrefix(path) ? l(path) : path),
  };
}

/* EN | हिं switcher — swaps the language segment, keeps path + query. */
export function LanguageSwitcher({ className }: { className?: string }) {
  const { lang } = useI18n();
  const pathname = usePathname() ?? "/en";

  function hrefFor(target: Lang): string {
    const parts = pathname.split("/").filter(Boolean);
    if (parts[0] === "en" || parts[0] === "hi") parts[0] = target;
    else parts.unshift(target);
    const query = typeof window !== "undefined" ? window.location.search : "";
    return "/" + parts.join("/") + query;
  }

  return (
    <div
      className={`flex overflow-hidden rounded-md border text-xs font-semibold ${className ?? ""}`}
    >
      {LANGS.map((code) => (
        <NextLink
          key={code}
          href={hrefFor(code)}
          aria-current={lang === code ? "true" : undefined}
          className={
            lang === code
              ? "bg-primary px-2.5 py-1.5 text-primary-foreground"
              : "px-2.5 py-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
          }
        >
          {code === "en" ? "EN" : "हिं"}
        </NextLink>
      ))}
    </div>
  );
}
