/* Top Speed Full-Package Interface Shell (APR-20261215-008, the Owner 2026-12-15)
   "Build all pages as full package interface not scroll pages. Access all pages
   from menu Dropbox [dropdown] for all platforms, apps, systems, websites"
   + "No scrolling" + each category its own page via dropdown, deep links own page.
   Viewport-fit shell: body never scrolls; one panel at a time; panel content
   scrolls internally only if needed. All content stays in the DOM (SEO).
   Menu dropdown lists Customer Pages + all 134 System Map areas, grouped +
   searchable; every item deep-links to its own page.
   Dropdown-only redesign (the Owner 2026-12-15 02:58 EST): "Create Dropbox
   menu only due to menu options lost or hidden. Do not create that setup
   again. Find super advanced placement and setup" + correction "No not
   change other setups/design. Only dropdown menu redesign/setup. Keep all
   else exactly." Tab-row removed; ONE dropdown holds This Page panels +
   all pages. Nothing else changed. */
(function(){
'use strict';
if(window.__fpShell)return;window.__fpShell=1;
var MENU_ONLY=true; /* the Owner 2026-12-16 restore ALL original: menu dropdown only, original page/header/scroll kept exactly, no panelizer */
/* Micrhoma fonts (the Owner 2026-12-15, monochrome interpretation: Liberation Mono/mono stack — wording uncertain, flagged): mono stack on shell pages. */
var MONO="'Liberation Mono',ui-monospace,SFMono-Regular,Menlo,Consolas,'DejaVu Sans Mono',monospace";
var REG=[{"name":"InterConnect OS 5.0 \u2014 Shared Integration Layer (Area 146)","group":"Platform & Systems","url":"/interconnect-os"},{"name":"Super Ads OS \u2014 FlyStream + PulseStream (Area 145)","group":"Marketing & Growth","url":"/super-ads"},{"name":"Top Speed Media Kit \u2014 Placements & Partner Directory (Area 144)","group":"Marketing & Growth","url":"/media-kit"},{"name":"FlyStream OS by AdStream — Text Ads (Area 143)","group":"Marketing & Growth","url":"/flystream-os"},{"name":"PDF Full Package \u2014 All 58 PDFs (Area 142)","group":"Marketing & Growth","url":"/pdf-full-package"},{"name":"Book OS \u2014 Service Setters & Dispatch","group":"\u2605 Book OS \u2014 Service Setters & Dispatch (Start Here)","url":"/book-os"},{"name":"BookPOS \u2014 Booking & Qualification Terminals","group":"\u2605 BookPOS \u2014 Separate from Book OS","url":"/bookpos"},{"name":"Super Booking Platform (Area 137)","group":"Bookings, Dispatch & Customers","url":"/super-booking"},{"name":"Ad Share Enterprise (Area 138)","group":"Marketing & Growth","url":"/ad-share"},{"name":"AdStream OS by Ad Share (Area 139)","group":"Marketing & Growth","url":"/adstream-os"},{"name":"Ad Snippet — Fly + Pulse (Area 140)","group":"Marketing & Growth","url":"/ad-snippet"},{"name":"Fly Stream by AdStream","group":"Marketing & Growth","url":"/fly-stream"},{"name":"Home \u2014 Top Speed Appliance","group":"Customer Pages \u2014 Own Page Each","url":"/"},{"name":"Book Service","group":"Customer Pages \u2014 Own Page Each","url":"/book"},{"name":"Appliance Repair","group":"Customer Pages \u2014 Own Page Each","url":"/appliance-repair"},{"name":"Refrigerator Repair","group":"Customer Pages \u2014 Own Page Each","url":"/refrigerator-repair"},{"name":"Washer Repair","group":"Customer Pages \u2014 Own Page Each","url":"/washer-repair"},{"name":"Dryer Repair","group":"Customer Pages \u2014 Own Page Each","url":"/dryer-repair"},{"name":"Dishwasher Repair","group":"Customer Pages \u2014 Own Page Each","url":"/dishwasher-repair"},{"name":"Oven & Stove Repair","group":"Customer Pages \u2014 Own Page Each","url":"/oven-stove-repair"},{"name":"Commercial Appliance Services","group":"Customer Pages \u2014 Own Page Each","url":"/commercial"},{"name":"Property Managers","group":"Customer Pages \u2014 Own Page Each","url":"/property-managers"},{"name":"Appliance Connect (Customers)","group":"Customer Pages \u2014 Own Page Each","url":"/connect"},{"name":"Appliance Connect Pro","group":"Customer Pages \u2014 Own Page Each","url":"/connect-pro"},{"name":"Appliance Pro (Commercial)","group":"Customer Pages \u2014 Own Page Each","url":"/appliance-pro"},{"name":"Customer App","group":"Customer Pages \u2014 Own Page Each","url":"/app"},{"name":"Ask Speedy","group":"Customer Pages \u2014 Own Page Each","url":"/speedy"},{"name":"Track My Tech","group":"Customer Pages \u2014 Own Page Each","url":"/track"},{"name":"Software / Service OS","group":"Customer Pages \u2014 Own Page Each","url":"/software"},{"name":"Offers & Rewards","group":"Customer Pages \u2014 Own Page Each","url":"/offers-rewards"},{"name":"Service Areas","group":"Customer Pages \u2014 Own Page Each","url":"/service-areas"},{"name":"Reviews","group":"Customer Pages \u2014 Own Page Each","url":"/reviews"},{"name":"About Us","group":"Customer Pages \u2014 Own Page Each","url":"/about"},{"name":"FAQs","group":"Customer Pages \u2014 Own Page Each","url":"/faqs"},{"name":"Contact Us","group":"Customer Pages \u2014 Own Page Each","url":"/contact-us"},{"name":"Estimate","group":"Customer Pages \u2014 Own Page Each","url":"/estimate"},{"name":"Request a Quote","group":"Customer Pages \u2014 Own Page Each","url":"/request-a-quote"},{"name":"Schedule Service","group":"Customer Pages \u2014 Own Page Each","url":"/schedule-service"},{"name":"Parts","group":"Customer Pages \u2014 Own Page Each","url":"/parts"},{"name":"Appliance Express — Shops & Stores (Area 155)","group":"Customer Pages — Own Page Each","url":"/appliance-express"},{"name":"Memberships / Plans","group":"Customer Pages \u2014 Own Page Each","url":"/memberships"},{"name":"Gift Cards","group":"Customer Pages \u2014 Own Page Each","url":"/gift-cards"},{"name":"Refer a Friend","group":"Customer Pages \u2014 Own Page Each","url":"/refer"},{"name":"Provider Join","group":"Customer Pages \u2014 Own Page Each","url":"/provider-join"},{"name":"Jobs","group":"Customer Pages \u2014 Own Page Each","url":"/jobs"},{"name":"Academy / Training","group":"Customer Pages \u2014 Own Page Each","url":"/academy"},{"name":"PulseStream","group":"Customer Pages \u2014 Own Page Each","url":"/pulsestream"},{"name":"PulseStream Connect","group":"Customer Pages \u2014 Own Page Each","url":"/pulsestream-connect"},{"name":"PulseStreet","group":"Customer Pages \u2014 Own Page Each","url":"/pulsestreet"},{"name":"Fly / Fly Stream","group":"Customer Pages \u2014 Own Page Each","url":"/fly"},{"name":"Everywhere Ads","group":"Customer Pages \u2014 Own Page Each","url":"/everywhere"},{"name":"Web Apps","group":"Customer Pages \u2014 Own Page Each","url":"/web-apps"},{"name":"OS Directory","group":"Customer Pages \u2014 Own Page Each","url":"/os-directory"},{"name":"Navigator (Staff)","group":"Customer Pages \u2014 Own Page Each","url":"/navigator"},{"name":"ApplianceMan (Staff)","group":"Customer Pages \u2014 Own Page Each","url":"/applianceman"},{"name":"Sign In","group":"Customer Pages \u2014 Own Page Each","url":"/sign-in"},{"name":"Create Account","group":"Customer Pages \u2014 Own Page Each","url":"/signup"},{"name":"Legal / Privacy","group":"Customer Pages \u2014 Own Page Each","url":"/privacy"},{"name":"ApplianceMan","group":"Command & Consoles","url":"/applianceman"},{"name":"AI Search Database Manager","group":"Command & Consoles","url":"/ai-search-manager"},{"name":"Super Speedy AI Calendar","group":"Command & Consoles","url":"/ai-calendar"},{"name":"Wave Platform \u2014 Desktop Organization, Portal Parity & Companies","group":"Command & Consoles","url":"/wave-platform"},{"name":"Integrations Hub","group":"Command & Consoles","url":"/integrations"},{"name":"Call Center \u2014 Speedy Dialer","group":"Command & Consoles","url":"/call-center"},{"name":"Lead Center","group":"Command & Consoles","url":"/lead-center"},{"name":"Wave Ops \u2014 Dispatch, Intake, Work Orders","group":"Command & Consoles","url":"/wave-ops"},{"name":"Communications Center","group":"Command & Consoles","url":"/communications"},{"name":"Campaigns Console","group":"Command & Consoles","url":"/campaigns"},{"name":"Top Speed Direct","group":"Command & Consoles","url":"/direct"},{"name":"Top Speed GeoSearch","group":"Command & Consoles","url":"/geosearch"},{"name":"Ad Network","group":"Command & Consoles","url":"/ad-network"},{"name":"FLY Network (FlyOS)","group":"Command & Consoles","url":"/fly"},{"name":"Top Speed Everywhere","group":"Command & Consoles","url":"/everywhere"},{"name":"PulseStreet","group":"Command & Consoles","url":"/pulsestreet"},{"name":"PulseStreet Marketing OS \u2014 Top Connect (Area 141)","group":"Marketing & Growth","url":"/pulsestreet-marketing"},{"name":"Top Speed 360 Care","group":"Command & Consoles","url":"/360-care"},{"name":"Top Speed Laundromat \u2014 Commercial Division","group":"Command & Consoles","url":"/laundry"},{"name":"BookPOS \u2014 Booking & Qualification Terminals","group":"Bookings, Dispatch & Customers","url":"/bookpos"},{"name":"BookNex \u2014 Architecture & Operations Layer","group":"Bookings, Dispatch & Customers","url":"/booknex"},{"name":"Top Speed Ignition \u2014 Predict","group":"Command & Consoles","url":"/sensor"},{"name":"Discovery OS \u2014 Top Speed 360","group":"Command & Consoles","url":"/discovery-os"},{"name":"Top Speed Intelligence\u2122","group":"Command & Consoles","url":"/intelligence"},{"name":"Customer Recovery","group":"Command & Consoles","url":"/recovery"},{"name":"Ads Super System","group":"Command & Consoles","url":"/ads-super-system"},{"name":"Network OS Directory","group":"Command & Consoles","url":"/os-directory"},{"name":"Turbo Boss","group":"Command & Consoles","url":"/turbo-boss"},{"name":"Management Oversight","group":"Command & Consoles","url":"/oversight"},{"name":"Remote Manager","group":"Command & Consoles","url":"/manager"},{"name":"Email Manager","group":"Bookings, Dispatch & Customers","url":"/book-os"},{"name":"Link Center \u2014 Send Links","group":"Bookings, Dispatch & Customers","url":"/link-center"},{"name":"Dispatch Dashboard","group":"Bookings, Dispatch & Customers","url":"/dispatch-dashboard"},{"name":"Exception Queue \u2014 Service Setters","group":"Bookings, Dispatch & Customers","url":"/dispatch-dashboard"},{"name":"Recovery Queues \u2014 Service Setters","group":"Bookings, Dispatch & Customers","url":"/dispatch-dashboard"},{"name":"Dispatch Capacity \u2014 Service Setters","group":"Bookings, Dispatch & Customers","url":"/dispatch-dashboard"},{"name":"Service Setters","group":"Bookings, Dispatch & Customers","url":"/service-setters-dispatch"},{"name":"Top Speed CRM 360","group":"Bookings, Dispatch & Customers","url":"/crm"},{"name":"Chat Insights","group":"Bookings, Dispatch & Customers","url":"/chats"},{"name":"Notifications","group":"Bookings, Dispatch & Customers","url":"/notifications"},{"name":"Track My Tech Console","group":"Bookings, Dispatch & Customers","url":"/track-console"},{"name":"Speedy Pro Booking","group":"Bookings, Dispatch & Customers","url":"/pro-booking"},{"name":"Work Time Account Access","group":"Accounts & Access","url":"/work-time-access"},{"name":"Speedy Verify \u2014 Access Codes","group":"Accounts & Access","url":"/applianceman#sec-verify"},{"name":"Layer 2 \u2014 2-Step Sign-In","group":"Accounts & Access","url":"/login"},{"name":"Multi-Account Sessions & Handoffs","group":"Accounts & Access","url":"/add-account"},{"name":"System Navigator X","group":"Accounts & Access","url":"/navigator"},{"name":"Workstation X","group":"Command & Consoles","url":"/workstation-x"},{"name":"Pepper \u2014 Systems Manager","group":"Command & Consoles","url":"/pepper"},{"name":"Platform Interconnect","group":"Command & Consoles","url":"/interconnect"},{"name":"Innovation OS \u2014 Portfolio Registry","group":"Command & Consoles","url":"/innovation-os"},{"name":"Finance OS","group":"Money","url":"/finance"},{"name":"Payments \u2014 Stripe Status","group":"Money","url":"https://top-speed-service-os.vercel.app/api/v1/payments/status"},{"name":"Top Speed Sales OS","group":"Money","url":"/sales-os"},{"name":"Wave Growth \u2014 Finance, Customer 360, Reputation and Sales","group":"Money","url":"/wave-growth"},{"name":"OS Systems \u2014 Updates","group":"Command & Consoles","url":"/os-updates"},{"name":"Marketing OS","group":"Marketing, Media & Ads","url":"/marketing-os"},{"name":"Top Speed Local OS","group":"Marketing, Media & Ads","url":"/local"},{"name":"Speed Local \u2014 Merchant Lead Center","group":"Marketing, Media & Ads","url":"/speed-local"},{"name":"Page Studio","group":"Marketing, Media & Ads","url":"/marketing-os/studio"},{"name":"SEO Dashboard","group":"Marketing, Media & Ads","url":"/marketing-os/seo"},{"name":"Google Accounts Registry","group":"Marketing, Media & Ads","url":"/marketing-os/google-accounts"},{"name":"Ad Studio","group":"Marketing, Media & Ads","url":"/ad-studio"},{"name":"Top Speed Facebook OS Manager","group":"Marketing, Media & Ads","url":"/facebook-os"},{"name":"Streaming Ads (Flywheel AI Advertising)","group":"Marketing, Media & Ads","url":"/ad-studio"},{"name":"Top Speed Ads","group":"Marketing, Media & Ads","url":"/ad-studio"},{"name":"Display Ads Streaming \\u2014 Ads Library","group":"Marketing, Media & Ads","url":"/"},{"name":"AdStream Providers (Top Speed Ads)","group":"Marketing, Media & Ads","url":"/ad-studio"},{"name":"Service OS Insights","group":"Marketing, Media & Ads","url":"/insights"},{"name":"Flywheel AI Advertising","group":"Marketing, Media & Ads","url":"/flywheel"},{"name":"Media OS","group":"Marketing, Media & Ads","url":"/media"},{"name":"Publish Center","group":"Marketing, Media & Ads","url":"/publish-center"},{"name":"Advertiser Console","group":"Marketing, Media & Ads","url":"/advertiser"},{"name":"Advertiser Plans & Billing (Flywheel)","group":"Marketing, Media & Ads","url":"/advertiser"},{"name":"Ad Specialist Accounts","group":"Marketing, Media & Ads","url":"/ad-specialist"},{"name":"Training Academy","group":"Training","url":"/academy"},{"name":"Pepper Lists","group":"Pepper Lists","url":"https://www.pepperlists.com"},{"name":"Pepper Lists Channel Connections","group":"Pepper Lists","url":"https://www.pepperlists.com"},{"name":"Review Moderation Queue","group":"Pepper Lists","url":"/book-os"},{"name":"Parts Supply OS","group":"Parts","url":"/parts"},{"name":"Appliance Plus Parts Supply (Vendor Partner)","group":"Parts","url":"https://applianceplus.vercel.app"},{"name":"Plus Select \u2014 Parts Update Center","group":"Parts","url":"/plus-select"},{"name":"SpeedStock Pro Parts \u2014 House Division Console","group":"Parts","url":"/speedstock-pro"},{"name":"Appliance Referral","group":"Network & Referrals","url":"/refer"},{"name":"Provider Network Site","group":"Network & Referrals","url":"https://topspeedapplianceservice.com"},{"name":"Pro Tech \u2014 Workforce Registry","group":"Network & Referrals","url":"/pro-tech"},{"name":"Appliance Pro Commercial \u2014 Service Network Site","group":"Network & Referrals","url":"https://appliancepro.net"},{"name":"Speedy Pro \u2014 Tech App","group":"Network & Referrals","url":"/speedy-pro"},{"name":"Tech App \u2014 Company Tech","group":"Network & Referrals","url":"/tech"},{"name":"Network Tech","group":"Network & Referrals","url":"/tech-network"},{"name":"Provider Join","group":"Network & Referrals","url":"/provider-join"},{"name":"Service OS Flagship","group":"Customer Surfaces","url":"https://topspeedserviceos.com"},{"name":"Book a Repair \u2014 Web Form","group":"Customer Surfaces","url":"/book"},{"name":"Appliance Connect \u2014 Customer App","group":"Customer Surfaces","url":"/app"},{"name":"Appliance Connect \u2014 App Website","group":"Customer Surfaces","url":"/app"},{"name":"Turbo AI Powered Search \u2014 turbo.ai","group":"Customer Surfaces","url":"https://turbo.ai"},{"name":"Appliance Connect Pro","group":"Customer Surfaces","url":"https://www.applianceconnectpro.com"},{"name":"Appliance Pro \u2014 Commercial Portal","group":"Customer Surfaces","url":"https://appliancepro.net"},{"name":"TopSpeedAppliance.net \u2014 Customer Website","group":"Customer Surfaces","url":"https://www.topspeedappliance.net"},{"name":"Cleanout Vents \u2014 Partner","group":"Customer Surfaces","url":"/cleanout-vents-site"},{"name":"The Four Engines \u2014 Explore","group":"Customer Surfaces","url":"/explore"},{"name":"Speedy \u2014 Customer AI","group":"Customer Surfaces","url":"/speedy"},{"name":"Vercel Dashboard","group":"External Dashboards","url":"https://vercel.com"},{"name":"GitHub","group":"External Dashboards","url":"https://github.com/starlabelgroup-cpu"},{"name":"Stripe Dashboard","group":"External Dashboards","url":"https://dashboard.stripe.com"},{"name":"Porkbun","group":"External Dashboards","url":"https://porkbun.com"},{"name":"Network Solutions","group":"External Dashboards","url":"https://www.networksolutions.com"},{"name":"Resend","group":"External Dashboards","url":"https://resend.com"},{"name":"Meta Business Suite","group":"External Dashboards","url":"https://business.facebook.com"},{"name":"Google \u2014 Ads, Business, Workspace","group":"External Dashboards","url":"https://ads.google.com"},{"name":"Top Speed Centers \u2014 Pilot Console","group":"Network & Referrals","url":"/centers"},{"name":"PulseStreet Partner Network \u2014 Pilot Console","group":"Network & Referrals","url":"/partner-network"},{"name":"Jobs \u2014 Careers Platform","group":"People & Hiring","url":"/jobs"},{"name":"Jobs OS \u2014 Applications Console","group":"People & Hiring","url":"/jobs-os"},{"name":"Traffic Truth \u2014 Visitor Verification","group":"Marketing & Growth","url":"/traffic-truth"},{"name":"SEO Command \u2014 PulseStreet SEO Engine","group":"Marketing & Growth","url":"/seo-command"},{"name":"TurboFind \u2014 Florida Discovery (Area 116)","group":"Marketing & Growth","url":"/turbofind"},{"name":"Super MegaMap Pack Reviews (Area 117)","group":"Marketing & Growth","url":"/megamap-reviews"},{"name":"Pepper Approval Log (Area 119)","group":"Command & Consoles","url":"/approval-log"},{"name":"City Rank Tracker (Area 120)","group":"Marketing & Growth","url":"/rank-tracker"},{"name":"Speed IndexNow \u2014 Super SEO Platform (Area 136)","group":"Marketing & Growth","url":"/speed-indexnow"},{"name":"Appliance Plus OS \u2014 Store + Parts Supply (Area 121)","group":"Parts","url":"https://appliance-plus-app.vercel.app"},{"name":"LiveSphere \u2014 Live Commerce (Area 122)","group":"Marketing & Growth","url":"https://livesphere-bay.vercel.app"},{"name":"Speed Flyers FlyOS + Fly Stream (Area 123)","group":"Marketing & Growth","url":"https://speed-flyers-flyos.vercel.app"},{"name":"Top Speed AdStream OS (Area 124)","group":"Marketing & Growth","url":"https://top-speed-adstream-os.vercel.app"},{"name":"Advertising Center (Area 125)","group":"Marketing & Growth","url":"https://top-speed-adstream-os.vercel.app/advertising-center"},{"name":"SpeedStation Super OS (Area 126)","group":"Marketing & Growth","url":"https://speedstation-os.vercel.app"},{"name":"Speed Flyers Playbook Campaigns (Area 127)","group":"Marketing & Growth","url":"https://speed-flyers-flyos.vercel.app/#playbook"},{"name":"API Gateway Upgrade \u2014 All Platform APIs (Area 128)","group":"Command & Consoles","url":"https://top-speed-service-os.vercel.app/api/v1/docs"},{"name":"Top Speed Customer OS \u2014 Customer Home (Area 129)","group":"Customer Surfaces","url":"/customer-os"},{"name":"Top Speed Web Apps \u2014 Separate Installable Apps (Area 130)","group":"Command & Consoles","url":"/web-apps"},{"name":"SpeedBoard SB-01..SB-12 (Area 131)","group":"Marketing & Growth","url":"/speedboard"},{"name":"SpeedBoard OS \u2014 Boards, QR Slots, Requests (Area 132)","group":"Marketing & Growth","url":"/speedboard-os"},{"name":"PulseStream 5.0 \u2014 Publisher Distribution (Area 133)","group":"Marketing & Growth","url":"/pulsestream"},{"name":"PulseStream Connect Enterprise 5.0 (Area 134)","group":"Marketing & Growth","url":"/pulsestream-connect"},{"name":"About Us","group":"Restored \u2014 All Pages","url":"/about-us"},{"name":"Customer Dashboard \u2014 Top Speed Appliance","group":"Restored \u2014 All Pages","url":"/account"},{"name":"Admin Control Center \u2014 Top Speed Appliance","group":"Restored \u2014 All Pages","url":"/admin"},{"name":"Connect Top Speed Ads OS \u2014 Top Speed Service OS","group":"Restored \u2014 All Pages","url":"/ads-os-connect"},{"name":"Top Speed Ads \u2014 Flywheel AI Advertising HQ","group":"Restored \u2014 All Pages","url":"/ads"},{"name":"Flywheel AI AdStream 2.0 \u2014 Continuous Ads","group":"Restored \u2014 All Pages","url":"/adstream"},{"name":"Advertise on Top Speed \u2014 Reach South Florida's Appliance Customers","group":"Restored \u2014 All Pages","url":"/advertise"},{"name":"Advertiser \u2014 Top Speed Service OS","group":"Restored \u2014 All Pages","url":"/advertiser-profile"},{"name":"Appliance Connect Pro \u2014 Top Speed Appliance","group":"Restored \u2014 All Pages","url":"/appliance-connect-pro"},{"name":"Appliance Connect \u2014 Top Speed Appliance","group":"Restored \u2014 All Pages","url":"/appliance-connect"},{"name":"Appliance Plug","group":"Restored \u2014 All Pages","url":"/appliance-plug-app"},{"name":"Appliance Pro \u2014 Commercial Accounts","group":"Restored \u2014 All Pages","url":"/appliance-pro-app"},{"name":"Appliance Pro \u2014 Commercial Appliance Service App","group":"Restored \u2014 All Pages","url":"/appliance-pro-site"},{"name":"Appliance Referral Program \u2014 Refer a Friend, Earn Service Credit","group":"Restored \u2014 All Pages","url":"/appliance-referral"},{"name":"Appliance Videos \u2014 Video Library & Search","group":"Restored \u2014 All Pages","url":"/appliance-videos"},{"name":"Ask Speedy AI","group":"Restored \u2014 All Pages","url":"/ask-speedy"},{"name":"The Break Room \u2014 Games & TV","group":"Restored \u2014 All Pages","url":"/breakroom"},{"name":"Commercial Appliance Services \u2014 Top Speed Appliance","group":"Restored \u2014 All Pages","url":"/commercial-appliance-services"},{"name":"Appliance Connect Pro App \u2014 Homeowners & Property Managers","group":"Restored \u2014 All Pages","url":"/connect-pro-app"},{"name":"Appliance Connect Pro \u2014 Homeowners & Property Managers","group":"Restored \u2014 All Pages","url":"/connect-pro-site"},{"name":"Creator & Publisher Sign-Up \u2014 Top Speed Media OS","group":"Restored \u2014 All Pages","url":"/creator-signup"},{"name":"Customer Accounts \u2014 Your Top Speed Dashboard","group":"Restored \u2014 All Pages","url":"/customer-accounts"},{"name":"Top Speed Dispatch \u2014 Service Setters Dispatch HQ","group":"Restored \u2014 All Pages","url":"/dispatch-site"},{"name":"Doorman Laundry by Top Speed \u2014 Laundromat Division","group":"Restored \u2014 All Pages","url":"/doorman"},{"name":"Get the Top Speed App \u2014 Top Speed Appliance","group":"Restored \u2014 All Pages","url":"/download"},{"name":"Enterprise One \u2014 Top Speed Executive Command Center","group":"Restored \u2014 All Pages","url":"/enterprise-one"},{"name":"Top Speed Enterprise Hub \u2014 Top Speed OS","group":"Restored \u2014 All Pages","url":"/enterprise"},{"name":"Top Speed Appliance \u2014 Reparaci\u00f3n de electrodom\u00e9sticos en el condado de Broward","group":"Restored \u2014 All Pages","url":"/es"},{"name":"Tell the Office \u2014 Top Speed Service OS","group":"Restored \u2014 All Pages","url":"/feedback"},{"name":"Fix My Appliance FL \u2014 Appliance Repair in South Florida","group":"Restored \u2014 All Pages","url":"/fix-fl-site"},{"name":"Top Speed Gaming OS \u2014 Top Speed Appliance","group":"Restored \u2014 All Pages","url":"/games"},{"name":"Top Speed Gaming OS \u2014 Workstation","group":"Restored \u2014 All Pages","url":"/gaming-os"},{"name":"My Appliances \u2014 Your Garage \u00b7 Top Speed Service OS","group":"Restored \u2014 All Pages","url":"/garage"},{"name":"Top Speed Group \u2014 Enterprise","group":"Restored \u2014 All Pages","url":"/group"},{"name":"Help Center \u2014 Top Speed Appliance","group":"Restored \u2014 All Pages","url":"/help"},{"name":"Home Appliance Services \u2014 Repair, Installation & Maintenance","group":"Restored \u2014 All Pages","url":"/home-appliance-services"},{"name":"Legal Documents \u2014 Terms & Conditions","group":"Restored \u2014 All Pages","url":"/legal"},{"name":"Top Speed Appliance \u2014 Links","group":"Restored \u2014 All Pages","url":"/links"},{"name":"Appliance Repair in Coral Springs, FL \u2014 Services & Booking","group":"City Listings \u2014 Own Page Each","url":"/listings/cities/coral-springs"},{"name":"Appliance Repair in Davie, FL \u2014 Services & Booking","group":"City Listings \u2014 Own Page Each","url":"/listings/cities/davie"},{"name":"Fort Lauderdale Appliance Services \u2014 Refrigerator, Washer, Dryer Repair & Bookin","group":"City Listings \u2014 Own Page Each","url":"/listings/cities/fort-lauderdale"},{"name":"Appliance Repair in Lauderdale Lakes, FL \u2014 Services & Booking","group":"City Listings \u2014 Own Page Each","url":"/listings/cities/lauderdale-lakes"},{"name":"Lauderhill Appliance Services \u2014 Refrigerator, Washer, Dryer Repair & Booking","group":"City Listings \u2014 Own Page Each","url":"/listings/cities/lauderhill"},{"name":"Appliance Repair in Margate, FL \u2014 Services & Booking","group":"City Listings \u2014 Own Page Each","url":"/listings/cities/margate"},{"name":"Appliance Repair in North Lauderdale, FL \u2014 Services & Booking","group":"City Listings \u2014 Own Page Each","url":"/listings/cities/north-lauderdale"},{"name":"Appliance Repair in Oakland Park, FL \u2014 Services & Booking","group":"City Listings \u2014 Own Page Each","url":"/listings/cities/oakland-park"},{"name":"Appliance Repair in Plantation, FL \u2014 Services & Booking","group":"City Listings \u2014 Own Page Each","url":"/listings/cities/plantation"},{"name":"Appliance Repair in Pompano Beach, FL \u2014 Services & Booking","group":"City Listings \u2014 Own Page Each","url":"/listings/cities/pompano-beach"},{"name":"Sunrise Appliance Services \u2014 Refrigerator, Washer, Dryer Repair & Booking","group":"City Listings \u2014 Own Page Each","url":"/listings/cities/sunrise"},{"name":"Appliance Repair in Tamarac, FL \u2014 Services & Booking","group":"City Listings \u2014 Own Page Each","url":"/listings/cities/tamarac"},{"name":"Live Service Listings \u2014 Appliance Repair in Broward","group":"City Pages \u2014 Own Page Each","url":"/listings"},{"name":"Appliance Installation \u2014 Book in Broward","group":"Service Listings \u2014 Own Page Each","url":"/listings/services/appliance-installation"},{"name":"Commercial Appliance Repair \u2014 Book in Broward","group":"Service Listings \u2014 Own Page Each","url":"/listings/services/commercial-appliance-repair"},{"name":"Cooktop Repair \u2014 Book in Broward","group":"Service Listings \u2014 Own Page Each","url":"/listings/services/cooktop-repair"},{"name":"Dishwasher Repair \u2014 Book in Broward","group":"Service Listings \u2014 Own Page Each","url":"/listings/services/dishwasher-repair"},{"name":"Dryer Repair \u2014 Book in Broward","group":"Service Listings \u2014 Own Page Each","url":"/listings/services/dryer-repair"},{"name":"Freezer / Ice Maker Repair \u2014 Book in Broward","group":"Service Listings \u2014 Own Page Each","url":"/listings/services/freezer-ice-maker-repair"},{"name":"Garbage Disposal Repair \u2014 Book in Broward","group":"Service Listings \u2014 Own Page Each","url":"/listings/services/garbage-disposal-repair"},{"name":"Microwave Repair \u2014 Book in Broward","group":"Service Listings \u2014 Own Page Each","url":"/listings/services/microwave-repair"},{"name":"Oven / Range Repair \u2014 Book in Broward","group":"Service Listings \u2014 Own Page Each","url":"/listings/services/oven-range-repair"},{"name":"Refrigerator Repair \u2014 Book in Broward","group":"Service Listings \u2014 Own Page Each","url":"/listings/services/refrigerator-repair"},{"name":"Washer Repair \u2014 Book in Broward","group":"Service Listings \u2014 Own Page Each","url":"/listings/services/washer-repair"},{"name":"Top Speed Live \u2014 Live Communications & Broadcasts","group":"Restored \u2014 All Pages","url":"/live"},{"name":"Appliance Repair in Aventura, FL","group":"City Pages \u2014 Own Page Each","url":"/locations/aventura"},{"name":"Appliance Repair in Bal Harbour, FL","group":"City Pages \u2014 Own Page Each","url":"/locations/bal-harbour"},{"name":"Appliance Repair in Belle Glade, FL","group":"City Pages \u2014 Own Page Each","url":"/locations/belle-glade"},{"name":"Appliance Repair in Boca Raton, FL","group":"City Pages \u2014 Own Page Each","url":"/locations/boca-raton"},{"name":"Appliance Repair in Boynton Beach, FL","group":"City Pages \u2014 Own Page Each","url":"/locations/boynton-beach"},{"name":"Appliance Repair in Coconut Creek, FL","group":"City Pages \u2014 Own Page Each","url":"/locations/coconut-creek"},{"name":"Appliance Repair in Cooper City, FL","group":"City Pages \u2014 Own Page Each","url":"/locations/cooper-city"},{"name":"Appliance Repair in Coral Gables, FL","group":"City Pages \u2014 Own Page Each","url":"/locations/coral-gables"},{"name":"Appliance Repair in Coral Springs, FL","group":"City Pages \u2014 Own Page Each","url":"/locations/coral-springs"},{"name":"Appliance Repair in Cutler Bay, FL","group":"City Pages \u2014 Own Page Each","url":"/locations/cutler-bay"},{"name":"Appliance Repair in Dania Beach, FL","group":"City Pages \u2014 Own Page Each","url":"/locations/dania-beach"},{"name":"Appliance Repair in Davie, FL","group":"City Pages \u2014 Own Page Each","url":"/locations/davie"},{"name":"Appliance Repair in Deerfield Beach, FL","group":"City Pages \u2014 Own Page Each","url":"/locations/deerfield-beach"},{"name":"Appliance Repair in Delray Beach, FL","group":"City Pages \u2014 Own Page Each","url":"/locations/delray-beach"},{"name":"Appliance Repair in Doral, FL","group":"City Pages \u2014 Own Page Each","url":"/locations/doral"},{"name":"Appliance Repair in Florida City, FL","group":"City Pages \u2014 Own Page Each","url":"/locations/florida-city"},{"name":"Appliance Repair in Fort Lauderdale, FL","group":"City Pages \u2014 Own Page Each","url":"/locations/fort-lauderdale"},{"name":"Appliance Repair in Greenacres, FL","group":"City Pages \u2014 Own Page Each","url":"/locations/greenacres"},{"name":"Appliance Repair in Hallandale Beach, FL","group":"City Pages \u2014 Own Page Each","url":"/locations/hallandale-beach"},{"name":"Appliance Repair in Hialeah Gardens, FL","group":"City Pages \u2014 Own Page Each","url":"/locations/hialeah-gardens"},{"name":"Appliance Repair in Hialeah, FL","group":"City Pages \u2014 Own Page Each","url":"/locations/hialeah"},{"name":"Appliance Repair in Hillsboro Beach, FL","group":"City Pages \u2014 Own Page Each","url":"/locations/hillsboro-beach"},{"name":"Appliance Repair in Hollywood, FL","group":"City Pages \u2014 Own Page Each","url":"/locations/hollywood"},{"name":"Appliance Repair in Homestead, FL","group":"City Pages \u2014 Own Page Each","url":"/locations/homestead"},{"name":"Service Locations","group":"City Pages \u2014 Own Page Each","url":"/locations"},{"name":"Appliance Repair in Jupiter, FL","group":"City Pages \u2014 Own Page Each","url":"/locations/jupiter"},{"name":"Appliance Repair in Key Biscayne, FL","group":"City Pages \u2014 Own Page Each","url":"/locations/key-biscayne"},{"name":"Appliance Repair in Lake Park, FL","group":"City Pages \u2014 Own Page Each","url":"/locations/lake-park"},{"name":"Appliance Repair in Lake Worth Beach, FL","group":"City Pages \u2014 Own Page Each","url":"/locations/lake-worth-beach"},{"name":"Appliance Repair in Lauderdale-by-the-Sea, FL","group":"City Pages \u2014 Own Page Each","url":"/locations/lauderdale-by-the-sea"},{"name":"Appliance Repair in Lauderdale Lakes, FL","group":"City Pages \u2014 Own Page Each","url":"/locations/lauderdale-lakes"},{"name":"Appliance Repair in Lauderhill, FL","group":"City Pages \u2014 Own Page Each","url":"/locations/lauderhill"},{"name":"Appliance Repair in Lazy Lake, FL","group":"City Pages \u2014 Own Page Each","url":"/locations/lazy-lake"},{"name":"Appliance Repair in Lighthouse Point, FL","group":"City Pages \u2014 Own Page Each","url":"/locations/lighthouse-point"},{"name":"Appliance Repair in Margate, FL","group":"City Pages \u2014 Own Page Each","url":"/locations/margate"},{"name":"Appliance Repair in Miami Beach, FL","group":"City Pages \u2014 Own Page Each","url":"/locations/miami-beach"},{"name":"Appliance Repair in Miami Gardens, FL","group":"City Pages \u2014 Own Page Each","url":"/locations/miami-gardens"},{"name":"Appliance Repair in Miami, FL","group":"City Pages \u2014 Own Page Each","url":"/locations/miami"},{"name":"Appliance Repair in Miramar, FL","group":"City Pages \u2014 Own Page Each","url":"/locations/miramar"},{"name":"Appliance Repair in North Lauderdale, FL","group":"City Pages \u2014 Own Page Each","url":"/locations/north-lauderdale"},{"name":"Appliance Repair in North Miami Beach, FL","group":"City Pages \u2014 Own Page Each","url":"/locations/north-miami-beach"},{"name":"Appliance Repair in North Miami, FL","group":"City Pages \u2014 Own Page Each","url":"/locations/north-miami"},{"name":"Appliance Repair in North Palm Beach, FL","group":"City Pages \u2014 Own Page Each","url":"/locations/north-palm-beach"},{"name":"Appliance Repair in Oakland Park, FL","group":"City Pages \u2014 Own Page Each","url":"/locations/oakland-park"},{"name":"Appliance Repair in Palm Beach Gardens, FL","group":"City Pages \u2014 Own Page Each","url":"/locations/palm-beach-gardens"},{"name":"Appliance Repair in Palm Beach, FL","group":"City Pages \u2014 Own Page Each","url":"/locations/palm-beach"},{"name":"Appliance Repair in Palm Springs, FL","group":"City Pages \u2014 Own Page Each","url":"/locations/palm-springs"},{"name":"Appliance Repair in Parkland, FL","group":"City Pages \u2014 Own Page Each","url":"/locations/parkland"},{"name":"Appliance Repair in Pembroke Park, FL","group":"City Pages \u2014 Own Page Each","url":"/locations/pembroke-park"},{"name":"Appliance Repair in Pembroke Pines, FL","group":"City Pages \u2014 Own Page Each","url":"/locations/pembroke-pines"},{"name":"Appliance Repair in Plantation, FL","group":"City Pages \u2014 Own Page Each","url":"/locations/plantation"},{"name":"Appliance Repair in Pompano Beach, FL","group":"City Pages \u2014 Own Page Each","url":"/locations/pompano-beach"},{"name":"Appliance Repair in Riviera Beach, FL","group":"City Pages \u2014 Own Page Each","url":"/locations/riviera-beach"},{"name":"Appliance Repair in Royal Palm Beach, FL","group":"City Pages \u2014 Own Page Each","url":"/locations/royal-palm-beach"},{"name":"Appliance Repair in Sea Ranch Lakes, FL","group":"City Pages \u2014 Own Page Each","url":"/locations/sea-ranch-lakes"},{"name":"Appliance Repair in Southwest Ranches, FL","group":"City Pages \u2014 Own Page Each","url":"/locations/southwest-ranches"},{"name":"Appliance Repair in Sunny Isles Beach, FL","group":"City Pages \u2014 Own Page Each","url":"/locations/sunny-isles-beach"},{"name":"Appliance Repair in Sunrise, FL","group":"City Pages \u2014 Own Page Each","url":"/locations/sunrise"},{"name":"Appliance Repair in Surfside, FL","group":"City Pages \u2014 Own Page Each","url":"/locations/surfside"},{"name":"Appliance Repair in Sweetwater, FL","group":"City Pages \u2014 Own Page Each","url":"/locations/sweetwater"},{"name":"Appliance Repair in Tamarac, FL","group":"City Pages \u2014 Own Page Each","url":"/locations/tamarac"},{"name":"Appliance Repair in Wellington, FL","group":"City Pages \u2014 Own Page Each","url":"/locations/wellington"},{"name":"Appliance Repair in West Palm Beach, FL","group":"City Pages \u2014 Own Page Each","url":"/locations/west-palm-beach"},{"name":"Appliance Repair in West Park, FL","group":"City Pages \u2014 Own Page Each","url":"/locations/west-park"},{"name":"Appliance Repair in Weston, FL","group":"City Pages \u2014 Own Page Each","url":"/locations/weston"},{"name":"Appliance Repair in Wilton Manors, FL","group":"City Pages \u2014 Own Page Each","url":"/locations/wilton-manors"},{"name":"Creator Workspace \u2014 Top Speed Media OS","group":"Restored \u2014 All Pages","url":"/media-creator"},{"name":"For Service Businesses","group":"Restored \u2014 All Pages","url":"/network-business"},{"name":"Top Speed Appliance Service Network \u2014 The Network Behind South Florida's Applian","group":"Restored \u2014 All Pages","url":"/network-site"},{"name":"Top Speed Provider Network \u2014 Get More Jobs. Zero Marketing Spend.","group":"Restored \u2014 All Pages","url":"/network"},{"name":"Top Speed News \u2014 Newsroom & Reporting","group":"Restored \u2014 All Pages","url":"/news"},{"name":"OS Hub \u2014 Every Top Speed Operating System in One Place","group":"Restored \u2014 All Pages","url":"/os-hub"},{"name":"Our Technicians","group":"Restored \u2014 All Pages","url":"/our-technicians"},{"name":"Engage Overdrive TV by Media OS \u2014 Top Speed Appliance","group":"Restored \u2014 All Pages","url":"/overdrive"},{"name":"Service OS Portal \u2014 Sign In & Create Account","group":"Restored \u2014 All Pages","url":"/portal"},{"name":"Top Speed for Property Managers \u2014 One Portal for Every Unit's Appliances","group":"Restored \u2014 All Pages","url":"/property-management"},{"name":"Provider Portal \u2014 Top Speed Appliance","group":"Restored \u2014 All Pages","url":"/provider"},{"name":"Top Speed Publishing \u2014 Articles & Digital Publications","group":"Restored \u2014 All Pages","url":"/publishing"},{"name":"Create Account \u2014 Top Speed Appliance","group":"Restored \u2014 All Pages","url":"/register"},{"name":"Turbo AI Powered Search","group":"Restored \u2014 All Pages","url":"/search"},{"name":"Service Areas & Landing Pages \u2014 65 Cities, 131 Pages","group":"Restored \u2014 All Pages","url":"/service-areas-directory"},{"name":"The Top Speed Service Network \u2014 Technicians & Dispatch","group":"Restored \u2014 All Pages","url":"/service-network"},{"name":"Service Setters \u2014 Top Speed Appliance","group":"Restored \u2014 All Pages","url":"/service-setters"},{"name":"Top Speed Service Network \u2014 Providers & Dispatch","group":"Restored \u2014 All Pages","url":"/service"},{"name":"Smart AI Booking \u2014 Book by Conversation","group":"Restored \u2014 All Pages","url":"/smart-booking"},{"name":"Top Speed Social Hub \u2014 Follow Top Speed Appliance","group":"Restored \u2014 All Pages","url":"/social-hub"},{"name":"Top Speed Social \u2014 Distribution & Community","group":"Restored \u2014 All Pages","url":"/social"},{"name":"Speedy AI \u2014 The Intelligence Layer of Top Speed Service OS","group":"Restored \u2014 All Pages","url":"/speedy-ai"},{"name":"Speedy Video \u2014 Top Speed's Video Network","group":"Restored \u2014 All Pages","url":"/speedy-video"},{"name":"Technician Portal \u2014 Top Speed Appliance","group":"Restored \u2014 All Pages","url":"/technician"},{"name":"Tell Speedy AI","group":"Restored \u2014 All Pages","url":"/tell-speedy"},{"name":"Tenant Service Request \u2014 Top Speed Appliance Repair","group":"Restored \u2014 All Pages","url":"/tenant-request"},{"name":"Top Reviews Console \u2014 Top Speed Service OS","group":"Restored \u2014 All Pages","url":"/top-reviews-console"},{"name":"Top Reviews and Rewards \u2014 Top Speed Appliance","group":"Restored \u2014 All Pages","url":"/top-reviews"},{"name":"Top Speed 360 Super Pack \u2014 Every Channel. One Membership.","group":"Restored \u2014 All Pages","url":"/top-speed-360"},{"name":"Top Speed OS \u2014 The Top Speed Enterprise","group":"Restored \u2014 All Pages","url":"/top-speed-os"},{"name":"Top Speed OS \u2014 The Operating System Behind Top Speed Appliance","group":"Restored \u2014 All Pages","url":"/topspeedos"},{"name":"Turbo Search","group":"Restored \u2014 All Pages","url":"/turbo-search"},{"name":"Speedy Live Video \u2014 Top Speed Appliance","group":"Restored \u2014 All Pages","url":"/video"},{"name":"Top Speed Videos \u2014 Searchable Repair Library","group":"Restored \u2014 All Pages","url":"/videos"},{"name":"Top Speed Web Ads \u2014 134 Florida Display Links","group":"Restored \u2014 All Pages","url":"/web-ads"}];
/* Menu audience filter (the Owner, 2026-12-18 — APR-20261218-004): "customers
   see customer platforms only, staff systems only when signed in as staff."
   The registry below stays complete; renderList() hides staff-tier entries
   unless the viewer's session carries a staff role. Classification sources
   (the registry's own): CONSOLE_ACCESS in apps/web/shared/access-badge.js
   (derived from the real server gates), the System Map areas'
   accessLabel/accessRoles/access strings (apps/api/src/data/systemMap.js,
   isStaffOnlyArea), and the public-face staff consoles whose records,
   reports and actions are staff-gated. FP_STAFF_URLS is the generated
   staff-only set for this 357-entry registry (158 staff / 199 customer);
   FP_STAFF_PREFIXES carries the CONSOLE_ACCESS route prefixes so console
   sub-pages stay staff-only too. Staff viewers see the full registry
   exactly as before — nothing removed, renamed or re-ordered. The viewer
   role read uses the session the pages already keep: TSOSVault.active()
   (tsos_sessions_v1) user.roles, else the roles array inside the
   tsos_token JWT — roles is always an ARRAY, never a singular .role.
   Clarification (the Owner, 2026-12-18): "Add only customer platforms,
   apps, features, options and information in both menus" — "move others
   to workstation console." The audience classification itself was
   re-audited by true purpose: advertiser back-offices, the seller
   back-office, the provider work app, developer tooling, the
   account-system entries and the marketing/ops system pages that read
   as public are staff-side in customer menus (FP_STAFF_URLS additions +
   FP_STAFF_KEYS for the two entries that share a URL with a customer
   entry). Their menu home is the workstation console (ApplianceMan
   All Platform Links + the System Navigator staff directory).
   FP_CUST_NAMES carries customer-view display names for genuinely
   public faces whose registry name is console language (Fly Stream
   by AdStream -> the FlyStream public ad-network page). Staff viewers
   still see the full registry, original names, exactly as before. */
var FP_STAFF_ROLES=['DISPATCHER','COMPANY_ADMIN','COMPANY_OWNER','PLATFORM_ADMIN','AD_SPECIALIST','MARKETING_MANAGER'];
var FP_STAFF_PREFIXES=['/work-time-access','/turbo-boss','/navigator','/pepper','/interconnect','/crm','/book-os','/pro-booking','/applianceman','/oversight','/dispatch-dashboard','/service-setters-dispatch','/notifications','/link-center','/insights','/ad-studio','/manager','/finance','/sales-os','/os-updates','/approval-log'];
var FP_STAFF_URLS={"/360-care":1,"/academy":1,"/ad-network":1,"/ad-share":1,"/ad-snippet":1,"/ad-specialist":1,"/ad-studio":1,"/add-account":1,"/admin":1,"/ads":1,"/ads-os-connect":1,"/ads-super-system":1,"/adstream":1,"/adstream-os":1,"/advertiser":1,"/advertiser-profile":1,"/ai-calendar":1,"/ai-search-manager":1,"/applianceman":1,"/applianceman#sec-verify":1,"/approval-log":1,"/book-os":1,"/booknex":1,"/bookpos":1,"/breakroom":1,"/call-center":1,"/campaigns":1,"/centers":1,"/chats":1,"/communications":1,"/creator-signup":1,"/crm":1,"/direct":1,"/discovery-os":1,"/dispatch-dashboard":1,"/dispatch-site":1,"/enterprise":1,"/enterprise-one":1,"/everywhere":1,"/facebook-os":1,"/finance":1,"/fly":1,"/flystream-os":1,"/flywheel":1,"/games":1,"/gaming-os":1,"/group":1,"/innovation-os":1,"/insights":1,"/integrations":1,"/intelligence":1,"/interconnect":1,"/interconnect-os":1,"/jobs-os":1,"/laundry":1,"/lead-center":1,"/link-center":1,"/local":1,"/login":1,"/manager":1,"/marketing-os":1,"/marketing-os/google-accounts":1,"/marketing-os/seo":1,"/marketing-os/studio":1,"/media":1,"/media-creator":1,"/media-kit":1,"/megamap-reviews":1,"/navigator":1,"/network":1,"/network-business":1,"/notifications":1,"/os-directory":1,"/os-hub":1,"/os-updates":1,"/oversight":1,"/partner-network":1,"/parts":1,"/pdf-full-package":1,"/pepper":1,"/plus-select":1,"/pro-booking":1,"/pro-tech":1,"/provider":1,"/publish-center":1,"/pulsestream":1,"/pulsestream-connect":1,"/pulsestreet":1,"/pulsestreet-marketing":1,"/rank-tracker":1,"/recovery":1,"/sales-os":1,"/sensor":1,"/seo-command":1,"/service":1,"/service-setters":1,"/service-setters-dispatch":1,"/social":1,"/software":1,"/speed-indexnow":1,"/speed-local":1,"/speedboard":1,"/speedboard-os":1,"/speedstock-pro":1,"/speedy-pro":1,"/super-ads":1,"/tech":1,"/tech-network":1,"/technician":1,"/top-reviews-console":1,"/top-speed-os":1,"/topspeedos":1,"/track-console":1,"/traffic-truth":1,"/turbo-boss":1,"/wave-growth":1,"/wave-ops":1,"/wave-platform":1,"/web-ads":1,"/work-time-access":1,"/workstation-x":1,"https://ads.google.com":1,"https://business.facebook.com":1,"https://dashboard.stripe.com":1,"https://github.com/starlabelgroup-cpu":1,"https://porkbun.com":1,"https://resend.com":1,"https://speed-flyers-flyos.vercel.app":1,"https://speed-flyers-flyos.vercel.app/#playbook":1,"https://speedstation-os.vercel.app":1,"https://top-speed-adstream-os.vercel.app":1,"https://top-speed-adstream-os.vercel.app/advertising-center":1,"https://top-speed-service-os.vercel.app/api/v1/docs":1,"https://top-speed-service-os.vercel.app/api/v1/payments/status":1,"https://vercel.com":1,"https://www.networksolutions.com":1};
function fpViewerRoles(){
  try{
    if(window.TSOSVault&&typeof window.TSOSVault.active==='function'){
      var act=window.TSOSVault.active();
      if(act&&act.user&&Array.isArray(act.user.roles)&&act.user.roles.length)return act.user.roles;
    }
  }catch(e){}
  try{
    var tok=localStorage.getItem('tsos_token');
    if(tok){
      var parts=String(tok).split('.');
      if(parts.length===3){
        var b64=parts[1].replace(/-/g,'+').replace(/_/g,'/');
        while(b64.length%4)b64+='=';
        var payload=JSON.parse(decodeURIComponent(Array.prototype.map.call(atob(b64),function(c){return '%'+('00'+c.charCodeAt(0).toString(16)).slice(-2);}).join('')));
        if(payload&&Array.isArray(payload.roles))return payload.roles;
      }
    }
  }catch(e){}
  return [];
}
function fpIsStaff(){
  var roles=fpViewerRoles();
  for(var i=0;i<roles.length;i++){if(FP_STAFF_ROLES.indexOf(roles[i])>=0)return true;}
  return false;
}
function fpStaffUrl(url){
  if(Object.prototype.hasOwnProperty.call(FP_STAFF_URLS,url))return true;
  for(var i=0;i<FP_STAFF_PREFIXES.length;i++){
    var p=FP_STAFF_PREFIXES[i];
    if(url===p||url.indexOf(p+'/')===0)return true;
  }
  return false;
}
var FP_STAFF_KEYS={"/|Display Ads Streaming \\u2014 Ads Library":1,"https://www.pepperlists.com|Pepper Lists Channel Connections":1};
var FP_CUST_NAMES={"/fly-stream|Fly Stream by AdStream":"FlyStream \u2014 Digital Ad Network"};
function fpStaffEntry(r){
  return Object.prototype.hasOwnProperty.call(FP_STAFF_KEYS,r.url+'|'+r.name);
}
var css=[
':root{--fp-bar:60px}',
'html.fp-on,html.fp-on body{height:100dvh!important;overflow:hidden!important;margin:0}',
'html.fp-on body,body.fp-menu-only{font-family:'+MONO+'!important}',
'html.fp-on body *:not(svg):not(path),body.fp-menu-only *:not(svg):not(path){font-family:inherit!important}',
'body.fp-menu-only:not(.fp-float){padding-top:60px}',
'body.fp-float #fpBar{top:62px;left:10px;right:auto;height:44px;border-radius:999px;border:2px solid #E5161A;padding:0 6px}',
'body.fp-float #fpBar .fp-brand,body.fp-float #fpCur,body.fp-float #fpBookBtn,body.fp-float #fpSpeedyBtn{display:none!important}',
'body.fp-float #fpDrop{top:112px}',
'#fpBar{position:fixed;top:0;left:0;right:0;height:var(--fp-bar);overflow:hidden;z-index:1300;display:flex;align-items:center;gap:10px;padding:0 12px;background:linear-gradient(180deg,#16376f,#071d47 54%,#030f27);color:#fff;border-bottom:3px solid #E5161A;box-shadow:inset 0 1px 0 rgba(255,255,255,.28),0 10px 24px rgba(2,8,22,.35);box-sizing:border-box;font-family:inherit}',
'#fpBar .fp-brand{display:flex;align-items:center;gap:9px;color:#fff;text-decoration:none;font-weight:900;font-size:17px;letter-spacing:.02em;white-space:nowrap;overflow:hidden;min-width:0}',
'#fpBar .fp-brand img{height:44px;width:auto;border-radius:6px;background:#fff}',
'#fpBar .fp-brand small{display:block;font-weight:700;color:#bcd2f5;font-size:10px;letter-spacing:.14em}',
'#fpMenuBtn,#fpBookBtn,#fpSpeedyBtn,#fpOverdriveBtn{border:0;border-radius:999px;padding:11px 18px;font-weight:800;font-size:15px;cursor:pointer;white-space:nowrap;display:inline-flex;align-items:center;gap:7px;text-decoration:none}',
'#fpMenuBtn{background:linear-gradient(180deg,#f2493f,#d61f26 52%,#ab0d14);color:#fff;box-shadow:inset 0 1px 0 rgba(255,255,255,.38),0 6px 14px rgba(90,4,10,.35)}',
'#fpBookBtn{background:linear-gradient(180deg,#ffffff,#e8eff9 55%,#cfdef2);color:#04122c;margin-left:auto;box-shadow:inset 0 1px 0 rgba(255,255,255,.6),0 6px 14px rgba(2,8,22,.30)}',
'#fpSpeedyBtn{background:linear-gradient(180deg,#1d4e9e,#123a7d 55%,#0a265c);color:#fff;box-shadow:inset 0 1px 0 rgba(255,255,255,.30)}',
'#fpOverdriveBtn{background:linear-gradient(180deg,#f2493f,#d61f26 52%,#ab0d14);color:#fff;box-shadow:inset 0 1px 0 rgba(255,255,255,.38),0 6px 14px rgba(90,4,10,.35)}',
'#fpDrop{position:fixed;top:calc(var(--fp-bar) + 4px);left:8px;z-index:1310;width:min(540px,96vw);max-height:calc(100dvh - var(--fp-bar) - 14px);background:#fff;color:#0b1b33;border:1px solid #c9d6ea;border-radius:16px;box-shadow:0 24px 60px rgba(3,12,30,.45);display:none;flex-direction:column;overflow:hidden}',
'#fpDrop.open{display:flex}',
'#fpDrop .fp-search{padding:12px;border-bottom:1px solid #e2eaf6;background:#f4f8ff}',
'#fpDrop input{width:100%;box-sizing:border-box;padding:12px 14px;border:2px solid #123a7d;border-radius:12px;font-size:16px}',
'#fpDrop .fp-count{font-size:12px;color:#46608c;margin-top:6px;font-weight:700}',
'#fpList{overflow-y:auto;padding:6px 0 14px;-webkit-overflow-scrolling:touch}',
'#fpList h3{margin:14px 16px 6px;font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:#E5161A}',
'#fpList a{display:flex;justify-content:space-between;gap:10px;padding:10px 16px;color:#0b1b33;text-decoration:none;font-weight:650;border-top:1px solid #eef3fa}',
'#fpList a:hover,#fpList a:focus{background:#eef4ff}',
'#fpList a span{color:#6b82a6;font-size:12px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:46%}',
'#fpView{position:fixed;top:calc(var(--fp-bar) + var(--fp-ad,0px));left:0;right:0;bottom:0;overflow:hidden}',
'body.fp-home #data-adstream-live-player{display:block!important;visibility:visible!important;opacity:1!important;position:fixed!important;top:var(--fp-bar);left:0;right:0;z-index:1200;max-height:42dvh;overflow:hidden}',
/* Compact ad stream (the Owner approved shrink): same player, all text/buttons/cards visible, smaller header footprint. */
'body.fp-home #data-adstream-live-player{height:224px!important;max-height:32dvh!important}',
'body.fp-home #data-adstream-live-player .adstream-inner{padding:8px 16px!important}',
'body.fp-home #data-adstream-live-player .adstream-head{font-size:11px!important;margin:0!important}',
'body.fp-home #data-adstream-live-player .adstream-headline{font-size:22px!important;line-height:1.05!important;margin:5px 0 3px!important}',
'body.fp-home #data-adstream-live-player .adstream-offer{font-size:13px!important;line-height:1.3!important}',
'body.fp-home #data-adstream-live-player .adstream-meta{margin-top:6px!important;font-size:11.5px!important}',
'body.fp-home #data-adstream-live-player .adstream-actions{margin-top:8px!important}',
'body.fp-home #data-adstream-live-player .adstream-actions a{padding:7px 16px!important;font-size:13.5px!important}',
'body.fp-home #data-adstream-live-player .adstream-promo{margin-top:4px!important}',
'body.fp-home #data-adstream-live-player .adstream-promo-cards{gap:6px!important}',
'body.fp-home #data-adstream-live-player .adstream-promo-card{padding:5px 8px!important}',
'body.fp-home #data-adstream-live-player .adstream-promo-card strong{font-size:12px!important}',
'body.fp-home #data-adstream-live-player .adstream-promo-card span{font-size:10.5px!important;-webkit-line-clamp:1!important}',
'@media(max-width:1023px){body.fp-home #data-adstream-live-player{height:244px!important;max-height:36dvh!important}body.fp-home #data-adstream-live-player .adstream-headline{font-size:20px!important}}',
'@media(max-width:760px){body.fp-home #data-adstream-live-player{height:316px!important;max-height:44dvh!important}body.fp-home #data-adstream-live-player .adstream-headline{font-size:19px!important}body.fp-home #data-adstream-live-player .adstream-offer{font-size:12.5px!important}body.fp-home #data-adstream-live-player .adstream-promo-card{padding:5px!important}body.fp-home #data-adstream-live-player .adstream-promo-card strong{font-size:11px!important}}',
/* More From Top Speed cards: homepage section below hero, out of ad player (the Owner approved 2026-12-15). */
'#ts-more-from{max-width:1180px;margin:28px auto;padding:0 16px;box-sizing:border-box;clear:both}',
'#ts-more-from h2{font-size:24px;color:#051739;margin:0 0 14px}',
'#ts-more-from .adstream-promo{position:static!important;margin:0!important;overflow:visible!important}',
'#ts-more-from .adstream-promo-cards{display:grid!important;grid-template-columns:repeat(auto-fit,minmax(min(170px,100%),1fr))!important;gap:12px!important;overflow:visible!important}',
'#ts-more-from .adstream-promo-card{display:block;padding:14px;border:1px solid #bccfec;border-radius:14px;background:#fff;color:#0b1b33;text-decoration:none;box-sizing:border-box;min-width:0}',
'#ts-more-from .adstream-promo-card strong{display:block;font-size:15px;line-height:1.25}',
'#ts-more-from .adstream-promo-card span{display:block;font-size:13px;line-height:1.4;color:#43536b;margin-top:4px}',
/* Hero actions (Owner voice 2026-12-15): Book service / Create Account / Call moved
   out of the ad player (were blurred/clipped at its bottom edge) to above the
   stoplight dots (.rt-herorow) at the top of the hero. Same buttons/links;
   menu + ad stream unchanged. */
'#ts-hero-actions{order:-1;display:flex;gap:12px;flex-wrap:wrap;margin:14px 0 16px;position:relative;z-index:2}',
'#ts-hero-actions .adstream-actions{display:flex!important;gap:12px;flex-wrap:wrap;margin:0!important;position:static!important}',
'#ts-hero-actions .adstream-actions a{white-space:nowrap}',
/* Turbo Search / Ask Speedy: fixed slots, no jumping, no overlap. */
'.tsq-btn,.tsw-btn,#speedyBtn{transition:none!important;animation:none!important;transform:none!important;height:44px!important;min-height:44px!important;box-sizing:border-box!important;position:fixed!important;right:16px!important;left:auto!important;top:auto!important;margin:0!important}',
'.tsw-btn,#speedyBtn{bottom:16px!important}',
'.tsq-btn{bottom:74px!important}',
'#ts-hero-actions .ts-track-btn{display:inline-flex;align-items:center;padding:10px 18px;border-radius:999px;background:#16a34a;color:#fff!important;border:2px solid #22c55e;font-weight:800;font-size:14px;text-decoration:none;white-space:nowrap}',
'#fpCur{flex:1;min-width:0;text-align:center;font-weight:800;font-size:13px;color:#bcd2f5;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
'#fpList .fp-panels{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:4px 16px 6px}',
'#fpList .fp-panels button{border:2px solid #123a7d;background:#fff;color:#04122c;border-radius:12px;padding:11px 10px;font-weight:800;font-size:13.5px;cursor:pointer;text-align:left}',
'#fpList .fp-panels button[aria-selected="true"]{background:#E5161A;border-color:#E5161A;color:#fff}',
'.fp-panel{position:absolute;inset:0;overflow-y:auto;overflow-x:hidden;-webkit-overflow-scrolling:touch;display:none;padding-bottom:120px;box-sizing:border-box}',
'.fp-panel.fp-active{display:block}',
/* Original homepage restored (Owner voice 2026-12-15): homepage body back like it was — all sections visible in normal flow; menu dropdown unchanged. Home only. */
'html.fp-on body.fp-home{height:auto!important;overflow:visible!important;padding-top:var(--fp-bar)}',
'html.fp-on.fp-home-html{height:auto!important;overflow:visible!important}',
'body.fp-home #fpView{position:static;overflow:visible}',
'body.fp-home .fp-panel{display:block;position:static;overflow:visible;padding-bottom:0}',
'body.fp-home #data-adstream-live-player{position:static!important}',
'body.fp-home .ts-header,body.fp-home header.site,body.fp-home .ribbon,body.fp-home [data-appliance-plus-snippet="header"],body.fp-home [data-livesphere-snippet="header"],body.fp-home [data-fly-stream-snippet="header"],body.fp-home [data-speedstation-snippet="header"],body.fp-home .flag-rail{display:none!important}',
'@media(max-width:900px){#fpOverdriveBtn{display:none!important}}',
'@media(max-width:640px){#fpBar{gap:8px;padding:0 10px}#fpBar .fp-brand small{display:none}#fpBar .fp-brand b{font-size:13px}#fpSpeedyBtn{display:none}#fpCur{display:none}#fpMenuBtn,#fpBookBtn{padding:10px 14px;font-size:14px;flex:none}}',
'@media(max-width:480px){#fpBar{gap:6px;padding:0 8px}#fpBar .fp-brand span{display:none}#fpBar .fp-brand img{height:26px}#fpBar .fp-brand{flex:none}#fpMenuBtn,#fpBookBtn{padding:9px 10px;font-size:12.5px}}',
/* P-155 D-158/D-157 residual: pills inset fully at all times, no periodic
   edge-nudge clip; content gutter so pills never overlay body text/card
   letters while scrolling (desktop/tablet); More From Top Speed full
   contrast; hero banner whole (no crop slicing its small text). */
'.sg-btn,.tsp-btn:not(.tsp-docked){left:16px!important;right:auto!important;margin:0!important;transform:none!important;animation:none!important;transition:none!important}',
'.tsq-btn,.tsw-btn,#speedyBtn{margin:0!important}',
'@media(min-width:1024px){body.fp-home .fp-panel{padding-left:176px;padding-right:176px}}',
'@media(min-width:761px) and (max-width:1023px){body.fp-home .fp-panel{padding-left:152px;padding-right:152px}}',
'#ts-more-from .adstream-promo-card{background:#fff!important;color:#051739!important;opacity:1!important}',
'#ts-more-from .adstream-promo-card strong{color:#051739!important;opacity:1!important}',
'#ts-more-from .adstream-promo-card span{color:#1d2f4d!important;opacity:1!important;-webkit-line-clamp:unset!important}',
'body.fp-home .nh-photo img{width:100%!important;height:auto!important;max-height:none!important;object-fit:contain!important;object-position:center top!important;display:block}',
'#ts-hero-actions{min-height:46px;align-items:center}',
/* Visible homepage-bottom footer (the Owner approve-all APR-20261215-025): compact clone of the
   original footer (all 70 links) at the bottom of the Home panel; Menu > Footer & Platform
   panel kept untouched. In-flow (not fixed) so it never overlaps pills/ad player/hero;
   bottom padding clears the fixed pill stack + sticky bar. */
'footer.fp-home-footer{margin-top:36px;padding:30px 0 170px!important;font-size:13.5px;line-height:1.55;clear:both}',
'footer.fp-home-footer .foot-grid{grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:18px 22px}',
'footer.fp-home-footer h3{margin-bottom:8px!important}',
'footer.fp-home-footer p{margin:6px 0}',
'@media(max-width:760px){footer.fp-home-footer{padding:24px 0 220px!important}}',
/* P-157 D-161 (APR-20261215-032): player sizes to content (fixed 224px cap +
   overflow:hidden clipped the Pulse strip appended inside it and spilled
   over the central panel/footer GET TOP SPEED band); reserved min-height
   so ad rotation never shifts the hero row. Strip is a sibling AFTER the
   player (see ensure), in-flow, full readable width. Consent contained
   inside viewport below menu bar with reserved body space. Offers/Ask
   Speedy bottoms fully inside viewport incl. safe-area. */
'body.fp-home #data-adstream-live-player{height:auto!important;max-height:none!important;overflow:visible!important;min-height:196px;box-sizing:border-box;clear:both;position:relative!important;z-index:1}',
'@media(max-width:1023px){body.fp-home #data-adstream-live-player{min-height:216px}}',
'@media(max-width:760px){body.fp-home #data-adstream-live-player{min-height:252px}}',
'body.fp-home #ts-pulse-mix{position:relative!important;z-index:1;clear:both;box-sizing:border-box;width:auto;max-width:calc(100vw - 20px);margin:10px;min-height:86px}',
'@media(max-width:760px){body.fp-home #ts-pulse-mix{min-height:132px}}',
'body.fp-home #fpView{clear:both}',
'body.fp-home .footer-ad{clear:both;position:relative;z-index:0}',
'html.fp-on body.fp-home{padding-top:calc(var(--fp-bar) + var(--tsiq-h,0px))!important}',
'body.fp-home .tsiq-bar{top:var(--fp-bar)!important;left:8px!important;right:8px!important;width:auto!important;max-width:calc(100vw - 16px)!important;box-sizing:border-box!important;flex-wrap:wrap!important;border-radius:0 0 12px 12px}',
'body.fp-home .tsiq-bar p{flex:1 1 220px;min-width:0;overflow-wrap:anywhere}',
'#ts-hero-actions{order:-1;min-height:46px;box-sizing:border-box}',
'@media(max-width:1023px){#ts-hero-actions{min-height:104px}}',
'@media(max-width:760px){#ts-hero-actions{min-height:104px}}',
'.tsw-btn,#speedyBtn{bottom:calc(16px + env(safe-area-inset-bottom,0px))!important}',
'.tsq-btn{bottom:calc(74px + env(safe-area-inset-bottom,0px))!important}',
'@media(min-width:761px){.tsp-btn:not(.tsp-docked){bottom:calc(16px + env(safe-area-inset-bottom,0px))!important}.sg-btn{bottom:calc(74px + env(safe-area-inset-bottom,0px))!important}}',
'@media(max-width:760px){.tsp-btn:not(.tsp-docked){bottom:calc(50px + env(safe-area-inset-bottom,0px))!important}.sg-btn{bottom:calc(87px + env(safe-area-inset-bottom,0px))!important}}',
/* P-159 (APR-20261215-038): close the empty light-gray band under the top
   nav on home. The player kept top:var(--fp-bar) from its old fixed rule
   after P-157 made it in-flow relative, leaving a 52px empty offset band
   above the ad player. top:auto rises player/strip/hero together;
   P-157 hero row, strip, pills, menu, footer untouched. */
'body.fp-home #data-adstream-live-player{top:auto!important}',
/* P-160 (APR-20261215-039) D-163/D-164: reserve the SETTLED home player
   height (196px desktop/tablet, 368px phone; settled content measured
   162px/333px incl. 12px pads) with overflow hidden, so the tall-ad
   transient (promo/actions still inside the player before the shell
   moves them out) can never push Track My Tech out of the first
   viewport, clip the pills, or shift layout on settle. The embed
   panel's 72px top/bottom padding was the empty dark-red band under
   the sticky nav; 12px pads close it. P-157 hero row/strip preserved.
   Pill bottoms raised 16->24px (stack slots +8) so Offers/Ask Speedy
   keep a visible margin at rest on flagship, /app and /search.
   Headline line-height/padding clears the "today." descender overlap.
   Interface bar stays in flow (never a sticky empty band). */
'body.fp-home #data-adstream-live-player{height:196px!important;min-height:196px!important;max-height:196px!important;overflow:hidden!important;padding-top:12px!important;padding-bottom:12px!important;box-sizing:border-box}',
'@media(max-width:760px){body.fp-home #data-adstream-live-player{height:368px!important;min-height:368px!important;max-height:368px!important}}',
'body.fp-home #data-adstream-live-player .adstream-inner{margin-top:0!important}',
'body.fp-home #data-adstream-live-player .adstream-headline,html.fp-main-guard #data-adstream-live-player .adstream-headline{line-height:1.18!important;padding-bottom:5px!important}',
'body.fp-home #data-adstream-live-player .adstream-offer,html.fp-main-guard #data-adstream-live-player .adstream-offer{margin-top:4px!important}',
'#ts-interface-bar{position:relative!important;top:auto!important}',
'.tsw-btn,#speedyBtn{bottom:calc(24px + env(safe-area-inset-bottom,0px))!important}',
'.tsq-btn{bottom:calc(82px + env(safe-area-inset-bottom,0px))!important}',
'.tsp-btn{bottom:calc(24px + env(safe-area-inset-bottom,0px))!important}',
'@media(min-width:761px){.sg-btn{bottom:calc(82px + env(safe-area-inset-bottom,0px))!important}}',
'@media(max-width:760px){.tsp-btn{bottom:calc(58px + env(safe-area-inset-bottom,0px))!important}.sg-btn{bottom:calc(95px + env(safe-area-inset-bottom,0px))!important}}'
].join('\n');
var st=document.createElement('style');st.id='fpShellCss';st.textContent=css;document.head.appendChild(st);
if(MENU_ONLY){document.body.classList.add('fp-menu-only');}else{document.documentElement.classList.add('fp-on');}
var isHome=(location.pathname==='/'||location.pathname==='/index.html');
if(isHome&&!MENU_ONLY){document.body.classList.add('fp-home');document.documentElement.classList.add('fp-home-html');}
/* P-156 D-159 blank main panel (/app + /search only): the FlyOS rotation
   embed's interface layer panelizes the host page (.ts-panel{display:none}
   except one active panel, the rest inert + aria-hidden, active panel
   height-locked to the viewport, html/body overflow hidden) and re-runs
   at 600/1800ms, so on /search the topbar became the only visible panel
   (search box hidden + inert) and on /app the phone page was height-
   locked below the header with no page scroll — blank navy main.
   Guard: on these two pages only, keep every embed panel rendered in
   normal flow (strip the hiding classes, inert/aria-hidden and the
   inline height lock whenever the embed re-applies them) and restore
   page scroll. Menu bar, ad player, pills and all content stay. */
if(/^\/(app|search)\/?$/.test(location.pathname)){
  document.documentElement.classList.add('fp-main-guard');
  if(/^\/search\/?$/.test(location.pathname))document.documentElement.classList.add('fp-search-page');
  var fpGuardCss=document.createElement('style');fpGuardCss.id='fpMainGuardCss';
  /* P-159 D-162 (/search only): the embed caps the ad player at 300px
     with overflow:hidden, half-cutting the bottom ad-tile row against
     the navy topbar below it. Size the player to its content on /search
     so every tile row ends cleanly above the search panel. Ad content,
     rotation, menu and pills unchanged; /app untouched. */
  fpGuardCss.textContent='html.fp-main-guard,html.fp-main-guard body,html.fp-main-guard.ts-interface,html.fp-main-guard.ts-interface body{height:auto!important;max-height:none!important;overflow:visible!important}'
  +'html.fp-search-page #data-adstream-live-player{height:auto!important;max-height:none!important;overflow:visible!important}'
  +'html.fp-search-page #data-adstream-live-player .adstream-inner{height:auto!important;max-height:none!important;overflow:visible!important}'
  +'html.fp-search-page #data-adstream-live-player .adstream-promo{overflow:visible!important}'
  +'html.fp-search-page [data-fly-rotation]>div{max-height:none!important;overflow:visible!important}';
  document.head.appendChild(fpGuardCss);
  var fpGuarded=[];
  var fpMainGuard=function(){
    Array.prototype.forEach.call(document.querySelectorAll('.ts-panel'),function(el){
      if(fpGuarded.indexOf(el)<0)fpGuarded.push(el);
      el.classList.remove('ts-panel','ts-panel-active');
    });
    /* The embed's sizer keeps re-setting the inline height lock on its
       remembered active panel even after the class is stripped. */
    fpGuarded.forEach(function(el){
      el.removeAttribute('inert');el.removeAttribute('aria-hidden');
      el.style.removeProperty('height');el.style.removeProperty('max-height');
    });
  };
  fpMainGuard();
  if(window.MutationObserver){
    var fpGuardTimer=null;
    new MutationObserver(function(){
      if(fpGuardTimer)return;
      fpGuardTimer=setTimeout(function(){fpGuardTimer=null;fpMainGuard();},60);
    }).observe(document.documentElement,{attributes:true,attributeFilter:['class','style','inert','aria-hidden'],subtree:true});
  }
  setInterval(fpMainGuard,800);
  window.__fpMainGuard=true;
}
/* P-160 D-163: pill bottom pin runs on menu-only pages too (/app, /search
   return early below, before the home pill-slot IIFE). Embed sets Offers
   bottom inline !important at 16px flush; pin visible 24px margin
   (stack +8, mobile dock offsets +8). Spacing only. */
(function(){var fpPillPin160=function(){var m=window.innerWidth<=760;var map={'.tsp-btn':m?58:24,'.tsw-btn':24,'#speedyBtn':24,'.tsq-btn':82,'.sg-btn':m?95:82};Object.keys(map).forEach(function(sel){Array.prototype.forEach.call(document.querySelectorAll(sel),function(el){var v='calc('+map[sel]+'px + env(safe-area-inset-bottom,0px))';if(el.style.getPropertyValue('bottom')!==v||el.style.getPropertyPriority('bottom')!=='important')el.style.setProperty('bottom',v,'important');});});};fpPillPin160();setInterval(fpPillPin160,800);if(window.MutationObserver)new MutationObserver(fpPillPin160).observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['style','class']});})();
function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');}
/* ---- top bar + dropdown ---- */
var bar=document.createElement('div');bar.id='fpBar';bar.setAttribute('data-fullpkg','bar');
bar.innerHTML='<button id="fpMenuBtn" aria-haspopup="true" aria-expanded="false" aria-controls="fpDrop"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>Menu ▾</button>'
+'<a class="fp-brand" href="/"><img src="/logo-header.jpg" alt="Top Speed Appliance"><span><b>TOP SPEED</b><small>ALL PLATFORMS · SYSTEMS · APPS</small></span></a>'
+'<span id="fpCur" aria-live="polite"></span>'
+'<a id="fpOverdriveBtn" href="/overdrive">Engage Overdrive</a>'
+'<a id="fpBookBtn" href="/book">Book Service</a>'
+'<button id="fpSpeedyBtn" type="button">Ask Speedy</button>';
document.body.appendChild(bar);
var drop=document.createElement('div');drop.id='fpDrop';drop.setAttribute('role','menu');drop.setAttribute('aria-label','All Top Speed pages and systems');
drop.innerHTML='<div class="fp-search"><input id="fpQ" type="search" placeholder="Search all pages, systems, apps…" aria-label="Search all pages"><div class="fp-count" id="fpCount"></div></div><div id="fpList"></div>';
document.body.appendChild(drop);
var listEl=drop.querySelector('#fpList'),qEl=drop.querySelector('#fpQ'),countEl=drop.querySelector('#fpCount');
function renderList(q){
  q=(q||'').trim().toLowerCase();var groups={},order=[],shown=0;var fpStaffViewer=fpIsStaff();
  REG.forEach(function(r){
    if(!fpStaffViewer&&(fpStaffUrl(r.url)||fpStaffEntry(r)))return;
    var dn=r.name;
    if(!fpStaffViewer){var ov=FP_CUST_NAMES[r.url+'|'+r.name];if(ov)dn=ov;}
    if(q && (dn+' '+r.group+' '+r.url).toLowerCase().indexOf(q)<0)return;
    if(!groups[r.group]){groups[r.group]=[];order.push(r.group);}
    groups[r.group].push(dn===r.name?r:{name:dn,group:r.group,url:r.url});shown++;
  });
  var html='';
  var pn=window.__fpPanels||[];
  var pm=pn.filter(function(n){return !q||n.toLowerCase().indexOf(q)>=0;});
  if(pm.length){
    html+='<h3>This Page</h3><div class="fp-panels">';
    pm.forEach(function(n){html+='<button type="button" data-fp-panel-btn="'+esc(n)+'" aria-selected="'+(window.__fpActivePanel===n?'true':'false')+'">'+esc(n)+'</button>';});
    html+='</div>';
  }
  order.forEach(function(g){
    html+='<h3>'+esc(g)+'</h3>';
    groups[g].forEach(function(r){html+='<a role="menuitem" href="'+esc(r.url)+'">'+esc(r.name)+'<span>'+esc(r.url)+'</span></a>';});
  });
  listEl.innerHTML=html||'<p style="padding:16px">No page matches. Try “book”, “dispatch”, “ads”.</p>';
  countEl.textContent=pm.length+' sections on this page · '+shown+' pages & systems — each opens its own page';
  window.__fpVisibleCount=shown;window.__fpStaffViewer=fpStaffViewer;
}
renderList('');
qEl.addEventListener('input',function(){renderList(qEl.value);});
listEl.addEventListener('click',function(e){
  var b=e.target.closest?e.target.closest('[data-fp-panel-btn]'):null;
  if(b&&window.__fpActivate){window.__fpActivate(b.getAttribute('data-fp-panel-btn'),true);setDrop(false);}
});
var menuBtn=bar.querySelector('#fpMenuBtn');
function setDrop(open){drop.classList.toggle('open',open);menuBtn.setAttribute('aria-expanded',open?'true':'false');if(open){renderList(qEl.value);setTimeout(function(){qEl.focus();},30);}}
menuBtn.addEventListener('click',function(e){e.stopPropagation();setDrop(!drop.classList.contains('open'));});
document.addEventListener('click',function(e){if(drop.classList.contains('open')&&!drop.contains(e.target))setDrop(false);});
document.addEventListener('keydown',function(e){if(e.key==='Escape')setDrop(false);});
bar.querySelector('#fpSpeedyBtn').addEventListener('click',function(){
  var b=document.getElementById('speedyBtn');
  if(b){b.click();}else{location.href='/speedy';}
});
/* ---- menu-only mode (staff/city/restored pages): dropdown only, page design/scroll kept exactly ---- */
if(MENU_ONLY){
  var appRoot=false;
  Array.prototype.forEach.call(document.body.children,function(el){
    if(el===bar||el===drop)return;
    var cs=window.getComputedStyle?getComputedStyle(el):null;
    if(cs&&(cs.position==='fixed'||cs.position==='absolute')&&el.offsetHeight>=window.innerHeight*0.95)appRoot=true;
  });
  if(appRoot||(window.getComputedStyle&&getComputedStyle(document.body).overflowY==='hidden'))document.body.classList.add('fp-float');
  else{
    Array.prototype.forEach.call(document.querySelectorAll('header'),function(el){
      var cs=getComputedStyle(el);var top=parseFloat(cs.top);
      if((cs.position==='sticky'||cs.position==='fixed')&&!isNaN(top)&&top<52&&el.offsetHeight<=140&&el.offsetWidth>window.innerWidth*0.5)el.style.top=(top+52)+'px';
    });
  }
  var curEl=document.getElementById('fpCur');if(curEl)curEl.textContent=(document.title||'').split('|')[0].trim();
  window.__fpRegistryCount=REG.length;window.__fpMenuOnly=true;return;
}
/* ---- panel interface: one panel at a time, no page scroll ---- */
var HOME_MAP={top:'Home',need:'Home',stories:'Home',services:'Services',masterpiece:'Why Top Speed',
 offers:'Options, Promotions & Ads',promise:'Why Top Speed',recentRepairs:'Reviews','ask-speedy':'Speedy AI',
 diagnose:'Diagnose',track:'Track My Tech',book:'Book Service',garage:'My Garage',plans:'Options, Promotions & Ads',
 brands:'Services',reviews:'Reviews',areas:'Service Areas',tips:'Tips & Guides',providers:'Providers',
 'app-access':'Platforms, Features & Apps'};
var panels=[],panelByName={};
var view=document.createElement('div');view.id='fpView';view.setAttribute('data-fullpkg','panels');
function getPanel(name){
  if(panelByName[name])return panelByName[name];
  var p=document.createElement('div');p.className='fp-panel';p.setAttribute('role','tabpanel');
  p.setAttribute('data-fp-panel',name);p.setAttribute('aria-label',name);
  view.appendChild(p);panelByName[name]=p;panels.push({name:name,el:p});return p;
}
function headingName(el,fallback){
  var h=el.querySelector&&el.querySelector('h1,h2');
  var t=h?h.textContent.trim().replace(/\s+/g,' '):'';
  if(t.length>34)t=t.slice(0,34)+'…';
  return t||fallback;
}
var skipSel='script,style,link,#fpBar,#fpDrop,#speedyBtn,#speedyPanel,.tsq-btn,.tsw-btn,.tsp-btn,.sg-btn';
function collect(){
  var blocks=[];
  if(isHome){
    var cur='Home';
    Array.prototype.forEach.call(document.body.children,function(el){
      if(el===bar||el===drop||el.matches(skipSel))return;
      if(el.classList&&(el.classList.contains('ts-header')||el.classList.contains('ribbon')||el.classList.contains('flag-rail')))return;
      if(el.tagName==='HEADER'&&el.classList.contains('site'))return;
      if(el.hasAttribute&&/header$/.test(el.getAttribute('data-appliance-plus-snippet')||''))return;
      if(el.id&&HOME_MAP[el.id])cur=HOME_MAP[el.id];
      else if(el.classList&&el.classList.contains('tse-panel'))cur='Platforms, Features & Apps';
      else if(el.hasAttribute&&(el.hasAttribute('data-appliance-plus-snippet')||el.hasAttribute('data-livesphere-snippet')||el.hasAttribute('data-fly-stream-snippet')||el.hasAttribute('data-speedstation-snippet')||el.hasAttribute('data-web-apps-snippet')))cur='Platforms, Features & Apps';
      else if(el.tagName==='FOOTER')cur='Footer & Platform';
      blocks.push({el:el,panel:cur});
    });
  }else{
    var sections=document.querySelectorAll('main > section, body > section');
    if(sections.length>=2){
      var used={};
      Array.prototype.forEach.call(document.body.children,function(el){
        if(el===bar||el===drop||el.matches(skipSel))return;
        if(el.tagName==='MAIN'){
          Array.prototype.forEach.call(el.children,function(ch){
            if(ch.matches(skipSel))return;
            if(ch.tagName==='SECTION'){
              var nm=headingName(ch,ch.id||'Section');
              if(used[nm])nm=nm+' '+(++used[nm]);else used[nm]=1;
              blocks.push({el:ch,panel:nm});
            }else blocks.push({el:ch,panel:'Overview'});
          });
        }else if(el.tagName==='SECTION'){
          var nm2=headingName(el,el.id||'Section');
          if(used[nm2])nm2=nm2+' '+(++used[nm2]);else used[nm2]=1;
          blocks.push({el:el,panel:nm2});
        }else if(el.tagName==='FOOTER')blocks.push({el:el,panel:'Footer & Platform'});
        else blocks.push({el:el,panel:'Overview'});
      });
    }else{
      Array.prototype.forEach.call(document.body.children,function(el){
        if(el===bar||el===drop||el.matches(skipSel))return;
        blocks.push({el:el,panel:el.tagName==='FOOTER'?'Footer & Platform':'Overview'});
      });
    }
  }
  return blocks;
}
var blocks=collect();
blocks.forEach(function(b){getPanel(b.panel).appendChild(b.el);});
document.body.appendChild(view);
/* Visible homepage-bottom footer (APR-20261215-025): clone the original footer (70 links,
   details + platform/workstation links) to the bottom of the Home panel so it is VISIBLE
   on the homepage; the original stays in Menu > Footer & Platform, nothing removed.
   Duplicate ids stripped in the clone so footer-ad/speedy scripts keep targeting originals. */
if(isHome&&panelByName['Home']&&panelByName['Footer & Platform']){ /* P-155 D-158: clone reachable at bottom of Home panel, no blank dead zone after Customer stories */
  var fpOrigFooter=panelByName['Footer & Platform'].querySelector('footer');
  if(fpOrigFooter&&!panelByName['Home'].querySelector('[data-fp-home-footer]')){
    var fpHomeFooter=fpOrigFooter.cloneNode(true);
    fpHomeFooter.removeAttribute('id');
    Array.prototype.forEach.call(fpHomeFooter.querySelectorAll('[id]'),function(n){n.removeAttribute('id');});
    fpHomeFooter.classList.add('fp-home-footer');
    fpHomeFooter.setAttribute('data-fp-home-footer','visible-homepage-bottom');
    fpHomeFooter.setAttribute('aria-label','Footer and platform information');
    panelByName['Home'].appendChild(fpHomeFooter);
    window.__fpHomeFooterLinks=fpHomeFooter.querySelectorAll('a[href]').length;
  }
}
/* P-160 D-164: "Analytics consent" link inside the visible navy home
   footer. The consent script appends it to the first <footer>, which on
   the homepage can be the panel footer outside the visible footer band;
   relocate (and dedupe) into footer.fp-home-footer. Link/behaviour kept. */
if(isHome){var fpConsentHome=function(){var foot=document.querySelector('footer.fp-home-footer');if(!foot)return;var links=document.querySelectorAll('.tsiq-footlink');Array.prototype.forEach.call(links,function(l,i){if(i===0){if(l.parentNode!==foot)foot.appendChild(l);}else if(l.parentNode!==foot){l.remove();}});};fpConsentHome();setInterval(fpConsentHome,1000);}
/* Ad stream header (the Owner approved): 139 rotating ads pinned under menu bar on homepage, panels offset below, no overlap/clipping. */
if(isHome){var pinAd=function(){var ad=document.getElementById('data-adstream-live-player');if(!ad)return;var vw=document.getElementById('fpView');if(vw&&ad.parentNode!==document.body)document.body.insertBefore(ad,vw);document.documentElement.style.setProperty('--fp-ad','0px');};pinAd();setInterval(pinAd,800);window.addEventListener('resize',pinAd);}

/* Advanced ad stream x PulseStream streaming network (the Owner approved 2026-12-15):
   mixes the display ad player with live PulseStream network data in one in-flow
   bar at the bottom of the header player. Static position, flex-wrap, no fixed
   overlay, so it can never overlap menu, hero, buttons or pills. Data is real:
   PulseStream rotation + connect APIs and FlyOS slot timing; no impressions or
   partner serving claimed. Nothing else changed. */
if(isHome){(function(){
var ROT='https://top-speed-service-os.vercel.app/api/v1/pulsestream/rotation';
var CON='https://top-speed-service-os.vercel.app/api/v1/pulsestream/connect';
var FLY='https://speed-flyers-flyos.vercel.app/api/rotation';
var state={mode:'mix',cur:null,next:null,total:139,secs:180,remain:null,channels:14,formats:18,block:'',live:false};
function esc(x){return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
function blockET(prog){try{var h=parseInt(new Intl.DateTimeFormat('en-US',{hour:'numeric',hour12:false,timeZone:'America/New_York'}).format(new Date()),10)%24;
var ranges=[[0,6],[6,9],[9,12],[12,15],[15,18],[18,21],[21,24]];
for(var i=0;i<ranges.length&&i<prog.length;i++){if(h>=ranges[i][0]&&h<ranges[i][1])return prog[i].name+' ('+prog[i].block+' ET)';}}catch(e){}return '';}
function detail(){
 if(state.mode==='display')return 'Display ads: 139 circulating creatives rotating every 3 minutes in the header player above.';
 if(state.mode==='streaming')return 'PulseStream streaming network: '+state.channels+' channels, '+state.formats+' formats'+(state.block?', now '+state.block:'')+'. Publisher placements serve only after written consent + domain verification.';
 var c=state.cur;
 return c?('Now circulating: '+c.id+' \u00b7 '+(c.city||'Florida')+' \u00b7 '+(c.channel||'network')+(state.next?' \u00b7 Up next '+state.next.id:'')+(state.remain!=null?' \u00b7 Next in '+Math.floor(state.remain/60)+':'+('0'+(state.remain%60)).slice(-2):'')):'PulseStream network connected \u00b7 live rotation reconnecting.';
}
function render(bar){
 var modes=[['mix','Mix'],['display','Display Ads'],['streaming','PulseStream']].map(function(m){
  return '<button type="button" class="ts-pm-mode" data-ts-pm-mode="'+m[0]+'" aria-pressed="'+(state.mode===m[0])+'">'+m[1]+'</button>';}).join('');
 bar.innerHTML='<span class="ts-pm-live" aria-hidden="true"></span>'
  +'<strong class="ts-pm-title">Ad Stream \u00d7 PulseStream Streaming Network</strong>'
  +'<span class="ts-pm-chip">'+(state.live?'LIVE':'CONNECTING')+'</span>'
  +'<span class="ts-pm-chip">'+state.total+' circulating \u00b7 '+state.secs+'s rotation</span>'
  +(state.block?'<span class="ts-pm-chip">'+esc(state.block)+'</span>':'')
  +'<span class="ts-pm-modes" role="group" aria-label="Ad stream display mode">'+modes+'</span>'
  +'<span class="ts-pm-detail">'+esc(detail())+'</span>'
  +'<span class="ts-pm-links"><a href="/pulsestream">PulseStream</a><a href="/pulsestream-connect">Connect</a><a href="/fly">Fly Stream</a><a href="/book">Book Service</a></span>'
  +'<span class="ts-pm-note">Florida only \u00b7 impressions not counted until analytics connected</span>';
 Array.prototype.forEach.call(bar.querySelectorAll('[data-ts-pm-mode]'),function(b){
  b.addEventListener('click',function(){state.mode=b.getAttribute('data-ts-pm-mode');render(bar);});});
}
function ensure(){
 var ad=document.getElementById('data-adstream-live-player');if(!ad)return null;
 if(!document.getElementById('ts-pulse-mix-style')){
  var st=document.createElement('style');st.id='ts-pulse-mix-style';
  st.textContent='#ts-pulse-mix{position:static!important;display:flex;flex-wrap:wrap;align-items:center;gap:8px;box-sizing:border-box;max-width:100%;margin:10px;padding:10px 12px;border:1px solid rgba(255,255,255,.35);border-radius:12px;background:rgba(6,13,29,.88);color:#fff;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12.5px;line-height:1.45;clear:both}'
  +'#ts-pulse-mix .ts-pm-live{width:9px;height:9px;border-radius:50%;background:#22c55e;flex:none}'
  +'#ts-pulse-mix .ts-pm-title{font-size:13px;letter-spacing:.02em}'
  +'#ts-pulse-mix .ts-pm-chip{border:1px solid rgba(255,255,255,.4);border-radius:999px;padding:2px 9px;white-space:normal}'
  +'#ts-pulse-mix .ts-pm-modes{display:inline-flex;flex-wrap:wrap;gap:6px}'
  +'#ts-pulse-mix .ts-pm-mode{cursor:pointer;border:1px solid rgba(255,255,255,.55);background:transparent;color:#fff;border-radius:999px;padding:4px 11px;font:inherit}'
  +'#ts-pulse-mix .ts-pm-mode[aria-pressed="true"]{background:#E5161A;border-color:#E5161A;font-weight:700}'
  +'#ts-pulse-mix .ts-pm-detail{flex:1 1 260px;min-width:0;overflow-wrap:anywhere}'
  +'#ts-pulse-mix .ts-pm-links{display:inline-flex;flex-wrap:wrap;gap:6px}'
  +'#ts-pulse-mix .ts-pm-links a{color:#fff;border:1px solid rgba(255,255,255,.55);border-radius:999px;padding:4px 11px;text-decoration:none}'
  +'#ts-pulse-mix .ts-pm-note{opacity:.85;flex:1 1 100%}';
  document.head.appendChild(st);}
 var bar=document.getElementById('ts-pulse-mix');
 if(!bar){bar=document.createElement('div');bar.id='ts-pulse-mix';bar.setAttribute('aria-label','Ad stream and PulseStream streaming network');render(bar);}
 if(bar.parentNode!==ad.parentNode||bar.previousSibling!==ad){if(ad.parentNode)ad.parentNode.insertBefore(bar,ad.nextSibling);else ad.appendChild(bar);}
 return bar;
}
function refresh(){
 if(document.hidden)return;
 var jobs=[fetch(ROT).then(function(r){return r.json();}),fetch(CON).then(function(r){return r.json();}),fetch(FLY).then(function(r){return r.json();})];
 Promise.allSettled(jobs).then(function(res){
  var rot=res[0].status==='fulfilled'?res[0].value:null;
  var con=res[1].status==='fulfilled'?res[1].value:null;
  var fly=res[2].status==='fulfilled'?res[2].value:null;
  if(rot&&rot.ok){state.cur=rot.current;state.total=rot.total||state.total;state.secs=rot.rotation_seconds||state.secs;state.live=true;}
  if(fly&&fly.ok){state.next=fly.next||null;state.remain=(typeof fly.seconds_remaining==='number')?fly.seconds_remaining:null;if(!state.cur)state.cur=fly.current;}
  if(con&&con.ok){state.channels=(con.channels||[]).length||state.channels;state.formats=(con.formats||[]).length||state.formats;state.block=blockET(con.programming_et||[]);}
  var bar=ensure();if(bar)render(bar);
  window.__tsPulseMix={live:state.live,total:state.total,current:state.cur?state.cur.id:null,mode:state.mode};
 }).catch(function(){var bar=ensure();if(bar)render(bar);});
}
ensure();refresh();setInterval(ensure,800);setInterval(refresh,30000);
document.addEventListener('visibilitychange',function(){if(!document.hidden)refresh();});
})();}
/* More From Top Speed (the Owner approved 2026-12-15): move the promo cards
   (Doorman, Laundry Pro, Cleanout Vents, PepperLists, LiveSphere,
   Appliance Plus, Speedy Video, SpeedStation, Web Apps) out of the ad
   player into a homepage section below the hero in the Home panel.
   Same DOM node, all cards/links kept, nothing removed; compact ad
   header and pill slots unchanged. Re-checked on an interval because
   the embed re-renders the player as ads rotate. */
if(isHome){var moveMore=function(){var ad=document.getElementById('data-adstream-live-player');if(!ad)return;var promo=ad.querySelector('.adstream-promo');if(!promo)return;var sec=document.getElementById('ts-more-from');if(!sec){sec=document.createElement('section');sec.id='ts-more-from';sec.setAttribute('aria-label','More From Top Speed');var home=panelByName['Home'];var hero=home?home.querySelector('.hero'):null;if(hero&&hero.parentNode===home)home.insertBefore(sec,hero.nextSibling);else if(home)home.appendChild(sec);else document.body.appendChild(sec);}var old=sec.querySelector('.adstream-promo');if(old&&old!==promo)old.remove();if(!/more from/i.test(promo.textContent||'')&&!sec.querySelector('h2')){var h2=document.createElement('h2');h2.textContent='More From Top Speed';sec.insertBefore(h2,sec.firstChild);}sec.appendChild(promo);};moveMore();setInterval(moveMore,800);}
/* Hero actions (Owner voice 2026-12-15): move Book service / Create Account /
   Call out of the ad player to above the stoplight dots in the hero, where
   they are fully visible and overlap nothing. Same DOM node/links; menu and
   ad stream unchanged. Re-checked on an interval because the embed
   re-renders the player as ads rotate. */
if(isHome){var ensureHeroBox=function(){var home=panelByName['Home'];var hero=home?home.querySelector('.hero'):null;if(!hero)return null;var nh=hero.querySelector('.nh')||hero;var row=hero.querySelector('.rt-herorow');var box=document.getElementById('ts-hero-actions');if(!box){box=document.createElement('div');box.id='ts-hero-actions';box.setAttribute('aria-label','Book service, create account, call, or track my tech');if(row&&row.parentNode===nh)nh.insertBefore(box,row);else nh.insertBefore(box,nh.firstChild);}if(!box.querySelector('.ts-track-btn')){var tb=document.createElement('a');tb.className='ts-track-btn';tb.href='/track';tb.textContent='Track My Tech';box.appendChild(tb);}return box;};ensureHeroBox();var moveActions=function(){var ad=document.getElementById('data-adstream-live-player');if(!ad)return;var act=ad.querySelector('.adstream-actions');if(!act)return;var home=panelByName['Home'];var hero=home?home.querySelector('.hero'):null;if(!hero)return;var nh=hero.querySelector('.nh')||hero;var row=hero.querySelector('.rt-herorow');var box=document.getElementById('ts-hero-actions');if(!box){box=document.createElement('div');box.id='ts-hero-actions';box.setAttribute('aria-label','Book service, create account, call, or track my tech');if(row&&row.parentNode===nh)nh.insertBefore(box,row);else nh.insertBefore(box,nh.firstChild);}var old=box.querySelector('.adstream-actions');if(old&&old!==act)old.remove();var tb2=box.querySelector('.ts-track-btn');if(tb2)box.insertBefore(act,tb2);else box.appendChild(act);ensureHeroBox();};moveActions();setInterval(moveActions,800);}
/* Turbo Search / Ask Speedy stable slots (the Owner approved): assign each
   right-side pill one fixed bottom slot once; never re-stack, never jump,
   never overlap. Slot 0 = Ask Speedy at 16px, Turbo Search above it. */
(function(){var SLOTS=[['.tsw-btn','calc(24px + env(safe-area-inset-bottom,0px))'],['#speedyBtn','calc(24px + env(safe-area-inset-bottom,0px))'],['.tsq-btn','calc(82px + env(safe-area-inset-bottom,0px))']];var LEFTPILLS=['.sg-btn','.tsp-btn']; /* P-160: docked Offers pill also pinned to 24px bottom margin */
var pinPills=function(){var both=document.querySelector('.tsw-btn')&&document.querySelector('#speedyBtn');SLOTS.forEach(function(pair){if(both&&pair[0]==='.tsw-btn')pair=['.tsw-btn','calc(140px + env(safe-area-inset-bottom,0px))'];Array.prototype.forEach.call(document.querySelectorAll(pair[0]),function(el){
  [['position','fixed'],['bottom',pair[1]],['right','16px'],['left','auto'],['top','auto'],['margin','0'],['transition','none'],['animation','none'],['transform','none'],['height','44px']].forEach(function(kv){
    if(el.style.getPropertyValue(kv[0])!==kv[1]||el.style.getPropertyPriority(kv[0])!=='important')el.style.setProperty(kv[0],kv[1],'important');});});});};
var pinLeft=function(){LEFTPILLS.forEach(function(sel){Array.prototype.forEach.call(document.querySelectorAll(sel),function(el){var bot=sel.indexOf('sg-btn')>=0?(window.innerWidth<=760?'calc(95px + env(safe-area-inset-bottom,0px))':'calc(82px + env(safe-area-inset-bottom,0px))'):(window.innerWidth<=760?'calc(58px + env(safe-area-inset-bottom,0px))':'calc(24px + env(safe-area-inset-bottom,0px))');[['position','fixed'],['left','16px'],['right','auto'],['bottom',bot],['margin','0'],['transition','none'],['animation','none'],['transform','none']].forEach(function(kv){if(el.style.getPropertyValue(kv[0])!==kv[1]||el.style.getPropertyPriority(kv[0])!=='important')el.style.setProperty(kv[0],kv[1],'important');});});});};
pinPills();pinLeft();
if(window.MutationObserver){var mo=new MutationObserver(function(){pinPills();pinLeft();});
  var watch=function(){SLOTS.forEach(function(pair){Array.prototype.forEach.call(document.querySelectorAll(pair[0]),function(el){if(!el.__fpWatched){el.__fpWatched=true;mo.observe(el,{attributes:true,attributeFilter:['style','class']});}});});LEFTPILLS.forEach(function(sel){Array.prototype.forEach.call(document.querySelectorAll(sel),function(el){if(!el.__fpWatchedL){el.__fpWatchedL=true;mo.observe(el,{attributes:true,attributeFilter:['style','class']});}});});};
  watch();new MutationObserver(function(){watch();pinPills();pinLeft();}).observe(document.body,{childList:true,subtree:true});}
setInterval(function(){pinPills();pinLeft();},2000);})();
/* tab order: Home, Book first (1-click booking), then appearance order */
var PRIORITY=['Home','Overview','Book Service','Services','Diagnose','Speedy AI','Track My Tech','Options, Promotions & Ads'];
panels.sort(function(a,b){
  var ia=PRIORITY.indexOf(a.name),ib=PRIORITY.indexOf(b.name);
  if(ia<0)ia=99;if(ib<0)ib=99;return ia-ib;
});
/* No tab row (the Owner 02:58): panels live inside the one dropdown. */
function activate(name,pushHash){
  if(!panelByName[name])name=panels[0].name;
  panels.forEach(function(p){
    p.el.classList.toggle('fp-active',p.name===name);
  });
  var cur=document.getElementById('fpCur');if(cur)cur.textContent=name;
  if(isHome&&pushHash&&panelByName[name])setTimeout(function(){panelByName[name].scrollIntoView({block:'start'});window.scrollBy(0,-70);},30);
  if(pushHash){try{history.replaceState(null,'','#panel='+encodeURIComponent(name));}catch(e){}}
  window.__fpActivePanel=name;
}
function panelForTarget(el){
  var n=el;
  while(n&&n!==document.body){
    if(n.classList&&n.classList.contains('fp-panel'))return n.getAttribute('data-fp-panel');
    n=n.parentElement;
  }
  return null;
}
function goHash(){
  var h=decodeURIComponent((location.hash||'').slice(1));
  if(!h)return false;
  if(h.indexOf('panel=')===0){activate(h.slice(6),false);return true;}
  var el=document.getElementById(h);
  if(el){var pn=panelForTarget(el);if(pn){activate(pn,false);
    setTimeout(function(){el.scrollIntoView({block:'start'});},30);return true;}}
  return false;
}
document.addEventListener('click',function(e){
  var a=e.target.closest?e.target.closest('a[href^="#"]'):null;
  if(!a)return;
  var id=a.getAttribute('href').slice(1);
  if(!id)return;
  var el=document.getElementById(decodeURIComponent(id));
  if(el){var pn=panelForTarget(el);if(pn){e.preventDefault();activate(pn,false);
    try{history.replaceState(null,'','#'+id);}catch(err){}
    setTimeout(function(){el.scrollIntoView({block:'start'});},30);}}
});
var bookBtn=bar.querySelector('#fpBookBtn');
if(isHome&&panelByName['Book Service']){
  bookBtn.addEventListener('click',function(e){e.preventDefault();activate('Book Service',true);
    var bk=document.getElementById('book');if(bk)setTimeout(function(){bk.scrollIntoView({block:'start'});},30);});
}
if(!goHash())activate(panels[0].name,false);
window.__fpPanels=panels.map(function(p){return p.name;});window.__fpActivate=activate;renderList(qEl.value);
window.__fpRegistryCount=REG.length;
})();

/* Tops Updates fleet footer (Area 153, the Owner 2026-12-18): every page
   on the shared shell gets the Tops Updates embed, which streams Top
   Speed's own house promotions into the footer placement (and any
   explicit data-tops-updates slots). Additive only — it never touches
   the header, menus or footer content; with no active footer promo it
   renders nothing. Guarded so it can never break the shell. */
(function () {
  try {
    if (window.__tuLoaded || document.querySelector('script[src*="tops-updates-embed"]')) return;
    var s = document.createElement('script');
    s.src = '/tops-updates-embed.js';
    s.defer = true;
    document.head.appendChild(s);
  } catch (e) { /* Tops Updates is additive only */ }
})();
