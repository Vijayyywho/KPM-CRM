import React from 'react';
import { motion } from 'framer-motion';
import {
    Zap, Camera, Video, Wind, Instagram, Globe, Cpu, Search,
    CheckCircle2, ArrowRight, Star, PenTool, Layout, Layers,
    Database, MessageSquare, BarChart3, Target, Award
} from 'lucide-react';

const ServiceSection = ({ title, subtitle, icon: Icon, color, children }: { title: string, subtitle: string, icon: any, color: string, children: React.ReactNode }) => (
    <section className="mb-16">
        <div className="flex items-center space-x-4 mb-8">
            <div className={`w-14 h-14 ${color} rounded-2xl flex items-center justify-center shadow-lg shadow-gray-200/50`}>
                <Icon size={28} className="text-white" />
            </div>
            <div>
                <h2 className="text-2xl font-black text-gray-900 tracking-tight">{title}</h2>
                <p className="text-sm font-bold text-gray-400 uppercase tracking-widest">{subtitle}</p>
            </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {children}
        </div>
    </section>
);

const ServiceCard = ({ title, items, footer }: { title: string, items: string[], footer?: string }) => (
    <motion.div
        whileHover={{ y: -5 }}
        className="bg-white rounded-[2rem] p-8 border border-gray-100 shadow-sm hover:shadow-xl hover:shadow-gray-200/40 transition-all group"
    >
        <h3 className="text-lg font-black text-gray-900 mb-6 flex items-center">
            <div className="w-2 h-2 bg-blue-600 rounded-full mr-3 group-hover:scale-150 transition-transform" />
            {title}
        </h3>
        <ul className="space-y-4">
            {items.map((item, i) => (
                <li key={i} className="flex items-start text-sm text-gray-600 font-medium">
                    <CheckCircle2 size={16} className="text-emerald-500 mr-3 mt-0.5 shrink-0" />
                    <span>{item}</span>
                </li>
            ))}
        </ul>
        {footer && (
            <div className="mt-8 pt-6 border-t border-gray-50">
                <p className="text-xs font-black text-blue-600 uppercase tracking-widest">{footer}</p>
            </div>
        )}
    </motion.div>
);

export const Services = () => {
    return (
        <div className="max-w-7xl mx-auto px-4 py-12">
            <header className="mb-20 text-center relative">
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-64 h-64 bg-blue-50 rounded-full blur-3xl opacity-50 -z-10" />
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                >
                    <span className="px-4 py-1.5 bg-blue-50 text-blue-600 rounded-full text-[10px] font-black uppercase tracking-[0.2em] mb-4 inline-block">Service Catalog 2024</span>
                    <h1 className="text-5xl md:text-6xl font-black text-gray-900 tracking-tighter mb-6">
                        Complete Service Scope
                    </h1>
                    <p className="text-lg text-gray-500 max-w-2xl mx-auto font-medium leading-relaxed">
                        I’ll now <span className="text-gray-900 font-bold underline decoration-blue-500 decoration-4">organize and professionalize all your services</span> so you can directly use this in quotation / proposal / website / brochure.
                    </p>
                </motion.div>
            </header>

            {/* Performance Marketing */}
            <ServiceSection
                title="Performance Marketing"
                subtitle="High-Intensity Growth"
                icon={Target}
                color="bg-red-500"
            >
                <ServiceCard
                    title="Ad Platform Management"
                    items={[
                        "Campaign Strategy & Setup",
                        "Ad Creative Design (2 Creatives per Campaign)",
                        "Ad Copywriting",
                        "Target Audience Research",
                        "Budget Allocation & Bidding Strategy",
                        "Keyword Research (for Google Ads)",
                        "Daily Campaign Optimization"
                    ]}
                />
                <ServiceCard
                    title="Analytics & Automation"
                    items={[
                        "Weekly Reports & Analytics",
                        "Lead Automation System",
                        "Conversion Tracking Setup",
                        "Retargeting Campaign Setup",
                        "Landing Page Suggestions",
                        "CPL Optimization"
                    ]}
                />
                <div className="bg-gradient-to-br from-red-500 to-pink-600 rounded-[2rem] p-8 text-white flex flex-col justify-between shadow-xl shadow-red-200/50">
                    <div>
                        <Zap size={32} className="mb-6 opacity-50" />
                        <h3 className="text-xl font-black mb-4">Ad Scope Included</h3>
                        <p className="text-sm font-medium opacity-90 leading-relaxed">
                            From Keyword Research to CPL Optimization, we handle the entire funnel to ensure maximum ROI on your ad spend.
                        </p>
                    </div>
                </div>
            </ServiceSection>

            {/* Photography & Video */}
            <ServiceSection
                title="Photography, Video & Drone"
                subtitle="Visual Excellence"
                icon={Camera}
                color="bg-indigo-500"
            >
                <ServiceCard
                    title="4K Video & Photography"
                    items={[
                        "4K Resolution: Crisp, detailed visuals",
                        "Superior Depth & Low-light capabilities",
                        "Wide-angle Room Shots",
                        "Close-up Detail Shots",
                        "Smooth Panning & Stabilization",
                        "Comprehensive Footage (Multiple takes)"
                    ]}
                />
                <ServiceCard
                    title="Drone Aerial Coverage"
                    items={[
                        "4K/HD Aerial Video Shooting",
                        "Smooth Cinematic Aerial Shots",
                        "High-res Aerial Photos (RAW + Edited)",
                        "Multiple Angles & Perspectives",
                        "Full Event/Site Cinematic Coverage"
                    ]}
                />
                <ServiceCard
                    title="Editing & Post-Production"
                    items={[
                        "Professional Color Grading",
                        "Video Refinements & Stabilization",
                        "Branding Integration & Transitions",
                        "Text Overlays & Feature Highlights",
                        "High-res & Web-optimized Formats",
                        "Custom Video Duration Support"
                    ]}
                />
            </ServiceSection>

            {/* Social Media Marketing */}
            <ServiceSection
                title="Social Media Marketing"
                subtitle="Complete Brand Management"
                icon={Instagram}
                color="bg-pink-500"
            >
                <ServiceCard
                    title="Monthly Deliverables"
                    items={[
                        "12 High-Quality Creatives",
                        "8 Static Posts (Menu, Offers, Ambience)",
                        "4 Reels (Prep, Concepts, Trending)",
                        "Content strategy (Offers/Seasonal)",
                        "Interactive Stories & Engagement"
                    ]}
                    footer="12 Assets Per Month"
                />
                <ServiceCard
                    title="Strategy & Analytics"
                    items={[
                        "Monthly Social Media Content Calendar",
                        "Social Media Page Optimization",
                        "Trending Hashtags & Captions",
                        "Posting & Scheduling Management",
                        "Competitor Analysis",
                        "Monthly Performance Report"
                    ]}
                    footer="Full Management"
                />
                <div className="bg-gray-900 rounded-[2rem] p-8 text-white">
                    <Award size={32} className="mb-6 text-pink-400" />
                    <h3 className="text-xl font-black mb-4">Brand Ecosystem</h3>
                    <p className="text-sm font-medium text-gray-400 leading-relaxed mb-6">
                        Complete strategy based on audience behavior, seasonal trends, and offer-based content curation.
                    </p>
                    <div className="flex flex-wrap gap-2">
                        {['Facebook', 'Instagram', 'Strategy'].map(x => (
                            <span key={x} className="px-3 py-1 bg-white/10 rounded-lg text-[10px] font-black uppercase tracking-wider">{x}</span>
                        ))}
                    </div>
                </div>
            </ServiceSection>

            {/* Website Development */}
            <ServiceSection
                title="Website Development"
                subtitle="Digital Infrastructure"
                icon={Globe}
                color="bg-blue-600"
            >
                <ServiceCard
                    title="Design & Hosting (Yearly)"
                    items={[
                        "Fully Responsive Modern UI",
                        "Interactive Elements & Animations",
                        "Free Lifetime SSL Certificate",
                        "1 Year Pro Hosting & Security",
                        "Performance Monitoring",
                        "Website Updates & Maintenance"
                    ]}
                />
                <ServiceCard
                    title="SEO & Integration"
                    items={[
                        "On-Page SEO & Keyword Integration",
                        "Google Indexing & Visibility Setup",
                        "WhatsApp & Social Integration",
                        "Contact & Lead Capture Forms",
                        "Social Sharing Features",
                        "Priority Support for 1 Year"
                    ]}
                />
                <ServiceCard
                    title="AI Cinematic Ads"
                    items={[
                        "Concept & Script Writing (TV-Style)",
                        "AI Cinematic Scene Design",
                        "Professional Voice-Over (Dual Lang)",
                        "Smooth Transitions & Brand CTA",
                        "Vertical Reel Format (9:16)",
                        "Duration: 30–40 Seconds"
                    ]}
                />
            </ServiceSection>

            {/* SEO Quarterly */}
            <ServiceSection
                title="Search Engine Optimization"
                subtitle="Quarterly Growth"
                icon={Search}
                color="bg-emerald-500"
            >
                <ServiceCard
                    title="Activities Included"
                    items={[
                        "Keyword Research (Local/Industry)",
                        "Competitor Keyword Analysis",
                        "On-Page SEO (Meta/Header/Alt)",
                        "Technical SEO (Speed/Sitemap/Robots)",
                        "Internal Linking & Structure Opt.",
                        "Mobile Optimization"
                    ]}
                />
                <ServiceCard
                    title="Content & Off-Page"
                    items={[
                        "Blog Strategy (8-10 Blogs/Month)",
                        "Backlink Building (High Authority)",
                        "Directory Submission & Social Bookmarking",
                        "Google Search Console & Analytics Mgmt",
                        "Detailed Ranking & Traffic Reports"
                    ]}
                />
                <div className="bg-emerald-50 rounded-[2rem] p-8 border border-emerald-100">
                    <Star size={32} className="mb-6 text-emerald-600" />
                    <h3 className="text-xl font-black text-gray-900 mb-4">Organic Dominance</h3>
                    <p className="text-sm font-medium text-gray-600 leading-relaxed">
                        Dominate your local market and industry search results with our comprehensive 12-week SEO sprint.
                    </p>
                </div>
            </ServiceSection>

            {/* Master Service List */}
            <section className="mt-20 relative">
                <div className="absolute inset-0 bg-blue-600 rounded-[3rem] -rotate-1 scale-105 opacity-5 -z-10" />
                <div className="bg-white border-2 border-gray-100 rounded-[3rem] p-12 md:p-20">
                    <div className="max-w-4xl mx-auto">
                        <div className="flex items-center space-x-3 text-blue-600 mb-6">
                            <Layers size={24} />
                            <span className="text-sm font-black uppercase tracking-[0.3em]">Master Service List</span>
                        </div>
                        <h2 className="text-4xl font-black text-gray-900 tracking-tight lg:text-5xl mb-12">
                            KPM Digital Solutions <br />
                            <span className="text-gray-400">Everything we offer.</span>
                        </h2>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                            <div className="space-y-4">
                                <h4 className="text-xs font-black text-gray-400 uppercase tracking-widest border-b border-gray-100 pb-2">Digital Marketing</h4>
                                <ul className="space-y-3">
                                    {['Social Media Marketing', 'Performance Marketing', 'Lead Generation', 'SEO Services', 'Marketing Strategy'].map(s => (
                                        <li key={s} className="text-sm font-bold text-gray-700 flex items-center">
                                            <ArrowRight size={14} className="mr-2 text-blue-500" /> {s}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                            <div className="space-y-4">
                                <h4 className="text-xs font-black text-gray-400 uppercase tracking-widest border-b border-gray-100 pb-2">Creative & Production</h4>
                                <ul className="space-y-3">
                                    {['Photography', 'Videography', 'Drone Shoot', 'Video Editing', 'AI Video Ads', 'Graphic Design'].map(s => (
                                        <li key={s} className="text-sm font-bold text-gray-700 flex items-center">
                                            <ArrowRight size={14} className="mr-2 text-indigo-500" /> {s}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                            <div className="space-y-4">
                                <h4 className="text-xs font-black text-gray-400 uppercase tracking-widest border-b border-gray-100 pb-2">Web & Automation</h4>
                                <ul className="space-y-3">
                                    {['Website Development', 'Landing Pages', 'CRM Automation', 'WhatsApp Automation', 'Reporting Systems', 'PPT Design'].map(s => (
                                        <li key={s} className="text-sm font-bold text-gray-700 flex items-center">
                                            <ArrowRight size={14} className="mr-2 text-emerald-500" /> {s}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </div>

                        <div className="mt-20 p-10 bg-gradient-to-br from-blue-600 to-indigo-700 rounded-[3rem] border border-blue-400/30 flex flex-col md:flex-row items-center justify-between gap-8 shadow-2xl shadow-blue-200">
                            <div className="text-white">
                                <h4 className="text-2xl font-black mb-2">Build Your Revenue Stack</h4>
                                <p className="text-base font-medium opacity-90 leading-relaxed max-w-xl">
                                    "Next I will help you create service packages like **Starter, Growth, Premium, Real Estate & Restaurant**. That will help your sales a lot."
                                </p>
                            </div>
                            <button className="px-10 py-5 bg-white text-blue-600 rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-gray-50 transition-all shadow-xl active:scale-95 shrink-0">
                                Get Package Strategy
                            </button>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
};
