import React from "react";
import { motion } from "motion/react";
import { 
  Shield, 
  MapPin, 
  Users, 
  QrCode, 
  AlertTriangle, 
  BarChart3, 
  CheckCircle2,
  ChevronRight,
  Mail,
  Smartphone,
  Globe,
  Lock
} from "lucide-react";
import { cn } from "../lib/utils";

export default function LandingPage({ onGetStarted, isSigningIn }: { onGetStarted: () => void, isSigningIn?: boolean }) {
  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900">
      {/* Navigation */}
      <nav className="fixed top-0 z-50 w-full border-b border-slate-200 bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-600 text-white shadow-lg shadow-red-200">
              <Shield className="h-6 w-6" />
            </div>
            <span className="text-2xl font-black tracking-tighter text-slate-900">V-A-C-U-A-T-E</span>
          </div>
          <div className="hidden items-center gap-8 md:flex">
            <a href="#features" className="text-sm font-medium text-slate-600 hover:text-red-600">Features</a>
            <a href="#solutions" className="text-sm font-medium text-slate-600 hover:text-red-600">Solutions</a>
            <a href="#pricing" className="text-sm font-medium text-slate-600 hover:text-red-600">Pricing</a>
            <button 
              onClick={onGetStarted}
              disabled={isSigningIn}
              className="rounded-full bg-slate-900 px-6 py-2.5 text-sm font-semibold text-white transition-all hover:bg-slate-800 hover:shadow-lg active:scale-95 disabled:opacity-50"
            >
              {isSigningIn ? "Signing In..." : "Sign In"}
            </button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-32 pb-20 lg:pt-48 lg:pb-32">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
            <motion.div 
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6 }}
            >
              <div className="inline-flex items-center gap-2 rounded-full bg-red-100 px-4 py-1.5 text-sm font-bold text-red-700">
                <AlertTriangle className="h-4 w-4" />
                Real-Time Emergency Response
              </div>
              <h1 className="mt-6 text-5xl font-black leading-[1.1] tracking-tight text-slate-900 sm:text-6xl xl:text-7xl">
                Evacuate with <span className="text-red-600">Confidence.</span>
              </h1>
              <p className="mt-8 text-lg leading-relaxed text-slate-600 sm:text-xl">
                The ultimate assembly and evacuation management system. From small teams to global enterprises, ensure every soul is accounted for in seconds. Real-time alerts, QR validation, and instant attendance metrics.
              </p>
              <div className="mt-10 flex flex-wrap gap-4">
                <button 
                  onClick={onGetStarted}
                  disabled={isSigningIn}
                  className="flex items-center gap-2 rounded-full bg-red-600 px-8 py-4 text-lg font-bold text-white shadow-xl shadow-red-200 transition-all hover:bg-red-700 hover:translate-y-[-2px] disabled:opacity-50"
                >
                  {isSigningIn ? "Initializing..." : "Start 10-Person Free Trial"}
                  <ChevronRight className="h-5 w-5" />
                </button>
                <div className="flex items-center gap-4 px-4 text-sm font-medium text-slate-500">
                  <div className="flex -space-x-2">
                    {[1,2,3,4].map(i => (
                      <div key={i} className="h-8 w-8 rounded-full border-2 border-white bg-slate-200" />
                    ))}
                  </div>
                  Trusted by 500+ Safety Officers
                </div>
              </div>
            </motion.div>
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.8, delay: 0.2 }}
              className="relative"
            >
              <div className="relative aspect-square overflow-hidden rounded-3xl bg-slate-200 shadow-2xl lg:aspect-[4/3]">
                {/* Placeholder for an app mockup image */}
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-br from-red-500 to-slate-900 p-8 text-white">
                  <QrCode className="h-32 w-32 opacity-20" />
                  <div className="mt-8 text-center">
                    <p className="text-2xl font-bold italic opacity-80">"100% Accountability in 45 seconds"</p>
                    <p className="mt-2 text-sm opacity-60">— Safety Director, Offshore Rig X-12</p>
                  </div>
                </div>
                {/* Floating Stats UI */}
                <div className="absolute top-8 right-8 rounded-2xl bg-white/90 p-4 shadow-xl backdrop-blur-sm sm:p-6">
                  <div className="flex items-center gap-4">
                    <div className="rounded-full bg-green-100 p-2 text-green-600">
                      <Users className="h-6 w-6" />
                    </div>
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-400">On-Site</p>
                      <p className="text-2xl font-black text-slate-900">482 <span className="text-sm font-medium text-slate-400">/ 500</span></p>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Values / Awareness Section */}
      <section id="features" className="py-24 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className="text-base font-bold uppercase tracking-[0.2em] text-red-600">Why Vacuate?</h2>
            <p className="mt-4 text-3xl font-black text-slate-900 sm:text-4xl lg:text-5xl">
              Every Second Counts in an Emergency.
            </p>
          </div>

          <div className="mt-20 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { 
                icon: Mail, 
                title: "Real-Time Alerts", 
                desc: "Send instant emergency emails with custom styles. Keep everyone informed instantly." 
              },
              { 
                icon: QrCode, 
                title: "QR Identification", 
                desc: "Individual QR codes for every member. Secure, time-limited, and instant validation." 
              },
              { 
                icon: Smartphone, 
                title: "Mobile Scanning", 
                desc: "No special hardware needed. Use any smartphone to scan and validate tickets." 
              },
              { 
                icon: BarChart3, 
                title: "Live Stats", 
                desc: "Watch the numbers move in real-time. Know exactly who is safe and who is remaining." 
              },
            ].map((feature, i) => (
              <div key={i} className="group rounded-3xl border border-slate-100 bg-slate-50 p-8 transition-all hover:bg-white hover:shadow-xl">
                <div className="mb-6 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-red-600 shadow-sm transition-all group-hover:bg-red-600 group-hover:text-white">
                  <feature.icon className="h-6 w-6" />
                </div>
                <h3 className="text-xl font-bold text-slate-900">{feature.title}</h3>
                <p className="mt-4 leading-relaxed text-slate-500">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Solutions / Use Cases */}
      <section id="solutions" className="py-24 bg-slate-50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-12 lg:flex-row lg:items-center">
            <div className="lg:w-1/2">
              <h2 className="text-4xl font-black text-slate-900">Versatile Protection for Any Environment</h2>
              <p className="mt-6 text-lg text-slate-600">
                Vacuate isn't just for offices. Our system is built to handle the toughest environments where technical proficiency varies and reliability is non-negotiable.
              </p>
              
              <ul className="mt-8 space-y-4">
                {[
                  { title: "Offshore/Onshore", desc: "Critical for remote sites with high safety standards." },
                  { title: "Corporate Offices", desc: "Daily attendance meets emergency readiness." },
                  { title: "Educational Institutions", desc: "Protecting students and staff systematically." },
                  { title: "Events & Gatherings", desc: "Temporary safety for hundreds of guests." }
                ].map((item, i) => (
                  <li key={i} className="flex gap-4">
                    <CheckCircle2 className="mt-1 h-5 w-5 flex-shrink-0 text-red-600" />
                    <div>
                      <h4 className="font-bold text-slate-900">{item.title}</h4>
                      <p className="text-sm text-slate-500">{item.desc}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
            <div className="grid grid-cols-2 gap-4 lg:w-1/2">
              <div className="space-y-4 pt-12">
                <div className="rounded-3xl bg-white p-2 shadow-lg">
                  <div className="aspect-[4/5] rounded-2xl bg-red-600/10 p-6">
                    <Users className="h-10 w-10 text-red-600" />
                    <h4 className="mt-4 font-black">Group Management</h4>
                    <p className="text-xs text-slate-500">Easily manage teams from 10 to 1000+.</p>
                  </div>
                </div>
                <div className="rounded-3xl bg-white p-2 shadow-lg">
                  <div className="aspect-square rounded-2xl bg-blue-600/10 p-6">
                    <Globe className="h-10 w-10 text-blue-600" />
                    <h4 className="mt-4 font-black">Multi-Language</h4>
                    <p className="text-xs text-slate-500">Support for global teams.</p>
                  </div>
                </div>
              </div>
              <div className="space-y-4">
                <div className="rounded-3xl bg-white p-2 shadow-lg">
                  <div className="aspect-square rounded-2xl bg-green-600/10 p-6">
                    <Smartphone className="h-10 w-10 text-green-600" />
                    <h4 className="mt-4 font-black">Mobile First</h4>
                    <p className="text-xs text-slate-500">Scanner works on any device.</p>
                  </div>
                </div>
                <div className="rounded-3xl bg-white p-2 shadow-lg">
                  <div className="aspect-[4/5] rounded-2xl bg-slate-900 text-white p-6">
                    <Lock className="h-10 w-10 text-red-500" />
                    <h4 className="mt-4 font-black">Data Privacy</h4>
                    <p className="text-xs text-slate-400">Robust measures to protect sensitive info.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How it Works Section */}
      <section id="how-it-works" className="py-24 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-black text-slate-900 sm:text-4xl">Get Ready in 3 Simple Steps</h2>
            <p className="mt-4 text-slate-600">The fastest setup in the safety management industry.</p>
          </div>

          <div className="grid gap-12 lg:grid-cols-3">
             {[
                { 
                   step: "01", 
                   title: "Import Your People", 
                   desc: "Upload your staff via Excel or input them manually. We instantly generate a unique, secure QR code for every individual." 
                },
                { 
                   step: "02", 
                   title: "Deploy Digital Badges", 
                   desc: "Staff receive their individual QR codes via email. These codes act as their digital assembly tickets during an emergency." 
                },
                { 
                   step: "03", 
                   title: "Scan & Account", 
                   desc: "In an emergency, use your phone to scan badges. Your dashboard updates live, showing exactly who is safe and who remains." 
                },
             ].map((step, i) => (
                <div key={i} className="relative p-8 rounded-3xl bg-slate-50 border border-slate-100 group transition-all hover:bg-white hover:shadow-xl">
                   <div className="text-6xl font-black text-red-600/10 group-hover:text-red-600/20 transition-all mb-4">
                      {step.step}
                   </div>
                   <h3 className="text-xl font-bold text-slate-900 mb-4">{step.title}</h3>
                   <p className="text-slate-500 leading-relaxed">{step.desc}</p>
                </div>
             ))}
          </div>
        </div>
      </section>

      {/* Quick Test Guide */}
      <section className="py-16 bg-slate-50 border-y border-slate-100">
        <div className="mx-auto max-w-4xl px-4 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-100 text-red-600 text-[10px] font-black uppercase tracking-widest mb-6">
            System Demo Flow
          </div>
          <h2 className="text-3xl font-black text-slate-900 mb-4">How to Test the System</h2>
          <p className="text-slate-600 mb-12">Follow these simple steps to verify the real-time safety tracking.</p>
          
          <div className="grid gap-4 text-left sm:grid-cols-2">
            {[
              { title: "1. Login", desc: "Click 'Get Started' and sign in with any Google account." },
              { title: "2. Add Staff", desc: "Go to 'Staff Directory' and add a member manually." },
              { title: "3. Get QR", desc: "Hover over the person in the list to reveal their unique QR code." },
              { title: "4. Scan & Verify", desc: "Open the 'QR Scanner' on your phone and scan the code." }
            ].map((step, i) => (
              <div key={i} className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex gap-4 items-start">
                <div className="h-8 w-8 rounded-full bg-red-600 text-white flex shrink-0 items-center justify-center font-black text-sm">
                  {i + 1}
                </div>
                <div>
                  <h4 className="font-bold text-slate-900">{step.title}</h4>
                  <p className="text-xs text-slate-500 mt-1">{step.desc}</p>
                </div>
              </div>
            ))}
          </div>
          
          <div className="mt-12">
             <button 
               onClick={onGetStarted}
               disabled={isSigningIn}
               className="rounded-2xl bg-red-600 px-10 py-5 text-lg font-black text-white shadow-xl shadow-red-200 transition-all hover:bg-red-700 active:scale-95 disabled:opacity-50"
             >
               {isSigningIn ? "Verifying..." : "Start Test Now"}
             </button>
          </div>
        </div>
      </section>

      {/* Pricing Section (original footer section below this) */}

      <section id="pricing" className="py-24 bg-white border-t border-slate-100">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className="text-4xl font-black text-slate-900 tracking-tight">Simple, Transparent Pricing</h2>
            <p className="mt-4 text-slate-600">Start for free, scale as you grow.</p>
          </div>

          <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
            {[
              { name: "Trial", limit: "10", reports: "2", price: "$0", color: "bg-slate-100" },
              { name: "Core", limit: "30", reports: "10", price: "$49", color: "bg-white", recommended: "SME" },
              { name: "Pro", limit: "50", reports: "30", price: "$79", color: "bg-white", recommended: "MNC" },
              { name: "Growth", limit: "100", reports: "60", price: "$149", color: "bg-white" },
              { name: "Scale", limit: "500", reports: "300", price: "$499", color: "bg-white" },
              { name: "Enterprise", limit: "1k", reports: "∞", price: "$899", color: "bg-white" },
              { name: "Custom", limit: "∞", reports: "∞", price: "Contact", color: "bg-red-600 text-white" },
            ].map((plan, i) => (
              <div key={i} className={cn(
                "flex flex-col rounded-3xl border border-slate-200 p-6 transition-all hover:scale-105 hover:shadow-xl relative overflow-hidden",
                plan.color
              )}>
                {plan.recommended && (
                  <div className="absolute top-0 right-0 px-2 py-0.5 bg-red-600 text-[7px] font-black text-white uppercase tracking-tighter rounded-bl-lg">
                    {plan.recommended === "SME" ? "Recommended for SME" : "Most Subscribed for MNC"}
                  </div>
                )}
                <p className="text-sm font-bold uppercase tracking-widest opacity-60">{plan.name}</p>
                <div className="mt-4 flex items-baseline gap-1">
                  <span className="text-3xl font-black">{plan.price}</span>
                  {plan.price !== "Contact" && <span className="text-xs opacity-60">/mo</span>}
                </div>
                <div className="mt-4 space-y-1">
                  <p className="text-xs font-bold text-slate-500 whitespace-nowrap">Up to {plan.limit} Pax</p>
                  <p className="text-[10px] font-medium text-slate-400">{plan.reports} Reports/mo</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-12 text-center">
            <p className="text-sm text-slate-500">All prices in USD. Payment integrated with <strong>Wise</strong> for local currency support.</p>
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <footer className="bg-slate-900 py-20 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-12 lg:grid-cols-2">
            <div>
              <div className="flex items-center gap-2">
                <Shield className="h-8 w-8 text-red-500" />
                <span className="text-2xl font-black tracking-tighter">V-A-C-U-A-T-E</span>
              </div>
              <p className="mt-6 max-w-md text-slate-400">
                Building safety solutions for the modern world. Integrated with nexcraftsystems.
              </p>
              <div className="mt-8 flex items-center gap-4">
                <a href="mailto:nexcraftsystems@gmail.com" className="flex items-center gap-2 rounded-full border border-slate-800 bg-slate-800/50 px-6 py-3 transition-all hover:bg-slate-800">
                  <Mail className="h-5 w-5 text-red-500" />
                  nexcraftsystems@gmail.com
                </a>
              </div>
            </div>
            <div className="rounded-3xl bg-slate-800/30 p-8 ring-1 ring-slate-800">
              <h3 className="text-xl font-bold">Inquiry Form</h3>
              <form className="mt-6 space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <input type="text" placeholder="Name" className="w-full rounded-xl border-none bg-slate-800 p-4 text-white placeholder:text-slate-500 focus:ring-2 focus:ring-red-500" />
                  <input type="email" placeholder="Email" className="w-full rounded-xl border-none bg-slate-800 p-4 text-white placeholder:text-slate-500 focus:ring-2 focus:ring-red-500" />
                </div>
                <textarea placeholder="Message" rows={4} className="w-full rounded-xl border-none bg-slate-800 p-4 text-white placeholder:text-slate-500 focus:ring-2 focus:ring-red-500"></textarea>
                <button type="submit" className="w-full rounded-xl bg-red-600 py-4 font-bold transition-all hover:bg-red-700 active:scale-95">Send Message</button>
              </form>
            </div>
          </div>
          <div className="mt-20 border-t border-slate-800 pt-8 text-center text-sm text-slate-500">
            &copy; {new Date().getFullYear()} Vacuate by Nexcraft Systems. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
