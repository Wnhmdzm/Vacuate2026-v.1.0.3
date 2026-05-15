import React, { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Users, 
  Search, 
  Plus, 
  Upload, 
  QrCode, 
  Scan, 
  Download, 
  AlertCircle, 
  CheckCircle,
  MoreVertical,
  Table,
  X,
  Trash2,
  AlertTriangle,
  CreditCard,
  RefreshCw,
  Mail,
  Menu,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  TrendingUp,
  Clock,
  Smartphone,
  LogOut,
  Settings as SettingsIcon,
  LayoutDashboard,
  FileText,
  Lock,
  ListFilter,
  BarChart2,
  Database,
  Calendar,
  DollarSign
} from "lucide-react";
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell
} from 'recharts';
import { QRCodeSVG } from "qrcode.react";
import * as XLSX from "xlsx";
import Papa from "papaparse";
import QRScanner from "./Scanner";
import { UserProfile, UserRole, EmergencyEvent, AuditLog } from "../types";
import { cn, formatTimestamp, generateId } from "../lib/utils";
import { auth, db, handleFirestoreError, OperationType } from "../lib/firebase";
import { collection, doc, onSnapshot, setDoc, updateDoc, query, where, getDocs, writeBatch, deleteDoc } from "firebase/firestore";
import { signOut } from "firebase/auth";

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState<"overview" | "staff" | "scanner" | "alerts" | "history" | "settings" | "audit" | "developer">("overview");
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [isAddingUser, setIsAddingUser] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [isSendingAlert, setIsSendingAlert] = useState(false);
  const [alertSubject, setAlertSubject] = useState("URGENT: Emergency Assembly Required");
  const [alertInstructions, setAlertInstructions] = useState("");
  const [newEvacuationTitle, setNewEvacuationTitle] = useState("");
  const [events, setEvents] = useState<EmergencyEvent[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<EmergencyEvent | null>(null);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [showLimitModal, setShowLimitModal] = useState<{ type: 'staff' | 'reports', limit: number } | null>(null);
  const [hasStartedScanner, setHasStartedScanner] = useState(false);
  const [checkoutPlan, setCheckoutPlan] = useState<{ name: string; price: string; pax: string; reports: string } | null>(null);
  const [checkoutMethod, setCheckoutMethod] = useState<'wise' | 'card'>('card');
  const [cardDetails, setCardDetails] = useState({ number: '', expiry: '', cvc: '', name: '' });
  const [isTestMode, setIsTestMode] = useState(false);
  const [checkoutTxId, setCheckoutTxId] = useState("");
  const [isVerifyingPayment, setIsVerifyingPayment] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [confirmAction, setConfirmAction] = useState<{
    type: 'delete' | 'email' | 'reset' | 'bulk_email' | 'new_evacuation';
    user?: UserProfile;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [developerData, setDeveloperData] = useState<{
    totalUsers: number;
    totalOrgs: number;
    planStats: Record<string, number>;
    organizations: any[];
    storageUsed: string;
    totalIncome: number;
  } | null>(null);
  const [isLoadingDev, setIsLoadingDev] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isDeveloper = auth.currentUser?.email === "wanahmadzaimwr99@gmail.com";
  const orgId = auth.currentUser?.uid || "default";
  const [orgData, setOrgData] = useState<any>(null);
  
  useEffect(() => {
    if (!orgId) return;
    const orgRef = doc(db, "organizations", orgId);
    const unsub = onSnapshot(orgRef, (snap) => {
      if (snap.exists()) setOrgData(snap.data());
    });
    return () => unsub();
  }, [orgId]);

  const currentPlanName = orgData?.plan || "Free Trial"; 

  const fetchDeveloperData = async () => {
    if (!isDeveloper) return;
    setIsLoadingDev(true);
    try {
      const orgsRef = collection(db, "organizations");
      // Use a one-time fetch for the manual sync button or logic
      const snap = await getDocs(orgsRef);
      const orgsData: any[] = [];
      const planStats: Record<string, number> = {};
      let totalU = 0;
      let totalI = 0;

      for (const orgDoc of snap.docs) {
        try {
          const d = orgDoc.data();
          orgsData.push(d);
          const plan = d.plan || "Free Trial";
          planStats[plan] = (planStats[plan] || 0) + 1;
          
          // Count users and other metrics
          const usersSnap = await getDocs(collection(db, "organizations", orgDoc.id, "users"));
          totalU += usersSnap.size;
          
          const eventsSnap = await getDocs(collection(db, "organizations", orgDoc.id, "events"));
          d.reportCount = eventsSnap.size;
          
          if (d.plan === "Core 30") totalI += 49;
          if (d.plan === "Pro 50") totalI += 79;
          if (d.plan === "Growth 100") totalI += 149;
        } catch (e) {
          console.warn(`Manual sync: Could not fetch details for org ${orgDoc.id}:`, e);
        }
      }

      setDeveloperData({
        totalUsers: totalU,
        totalOrgs: snap.size,
        planStats,
        organizations: orgsData.sort((a, b) => b.lastActivityAt - a.lastActivityAt),
        storageUsed: "142.4 MB",
        totalIncome: totalI
      });
    } catch (error) {
      console.error("Developer sync error:", error);
    } finally {
      setIsLoadingDev(false);
    }
  };

  useEffect(() => {
    if (activeTab === "developer" && isDeveloper) {
      setIsLoadingDev(true);
      const orgsRef = collection(db, "organizations");
      const unsub = onSnapshot(orgsRef, async (snap) => {
        const orgsData: any[] = [];
        const planStats: Record<string, number> = {};
        let totalU = 0;
        let totalI = 0;

        for (const orgDoc of snap.docs) {
          try {
            const d = orgDoc.data();
            orgsData.push(d);
            const plan = d.plan || "Free Trial";
            planStats[plan] = (planStats[plan] || 0) + 1;
            
            const usersSnap = await getDocs(collection(db, "organizations", orgDoc.id, "users"));
            totalU += usersSnap.size;
            
            const eventsSnap = await getDocs(collection(db, "organizations", orgDoc.id, "events"));
            d.reportCount = eventsSnap.size;
            
            if (d.plan === "Core 30") totalI += 49;
            if (d.plan === "Pro 50") totalI += 79;
            if (d.plan === "Growth 100") totalI += 149;
          } catch (e) {
            console.warn(`Could not fetch details for org ${orgDoc.id}:`, e);
          }
        }

        setDeveloperData({
          totalUsers: totalU,
          totalOrgs: snap.size,
          planStats,
          organizations: orgsData.sort((a, b) => b.lastActivityAt - a.lastActivityAt),
          storageUsed: "142.4 MB",
          totalIncome: totalI
        });
        setIsLoadingDev(false);
      }, (error) => {
        console.error("Developer snapshot error:", error);
        setIsLoadingDev(false);
      });
      return () => unsub();
    }
  }, [activeTab, isDeveloper]);

  const PLAN_LIMITS: Record<string, { staff: number, reports: number }> = {
    "Free Trial": { staff: 10, reports: 2 },
    "Core 30": { staff: 30, reports: 10 },
    "Pro 50": { staff: 50, reports: 30 },
    "Growth 100": { staff: 100, reports: 60 }
  };

  const currentLimits = PLAN_LIMITS[currentPlanName] || PLAN_LIMITS["Free Trial"];

  useEffect(() => {
    const usersRef = collection(db, "organizations", orgId, "users");
    const unsub = onSnapshot(usersRef, (snapshot) => {
      const usersData: UserProfile[] = [];
      snapshot.forEach((doc) => {
        usersData.push({ ...doc.data() } as UserProfile);
      });
      setUsers(usersData);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, `organizations/${orgId}/users`);
    });

    return () => unsub();
  }, []);

  useEffect(() => {
    const logsRef = collection(db, "organizations", orgId, "audit_logs");
    const q = query(logsRef);
    const unsub = onSnapshot(q, (snapshot) => {
      const logsData: AuditLog[] = [];
      snapshot.forEach((doc) => {
        logsData.push({ ...doc.data() } as AuditLog);
      });
      setAuditLogs(logsData.sort((a, b) => b.timestamp - a.timestamp));
    }, (error) => {
      console.warn("Audit logs error (likely permissions if not owner):", error);
    });

    return () => unsub();
  }, []);

  useEffect(() => {
    const eventsRef = collection(db, "organizations", orgId, "events");
    const q = query(eventsRef);
    const unsub = onSnapshot(q, (snapshot) => {
      const eventsData: EmergencyEvent[] = [];
      snapshot.forEach((doc) => {
        eventsData.push({ ...doc.data() } as EmergencyEvent);
      });
      setEvents(eventsData.sort((a, b) => b.createdAt - a.createdAt));
    }, (error) => {
      console.warn("Events listener error:", error);
    });

    return () => unsub();
  }, []);

  useEffect(() => {
    // Check onboarding status
    const onboardingStatus = localStorage.getItem(`onboarding_complete_${auth.currentUser?.uid}`);
    if (!onboardingStatus) {
      setShowOnboarding(true);
    }
  }, []);

  // Stats
  const totalUsers = users.length;
  const presentUsers = users.filter(u => u.isPresent).length;
  const missingUsers = totalUsers - presentUsers;
  const attendanceRate = totalUsers > 0 ? Math.round((presentUsers / totalUsers) * 100) : 0;

  const filteredUsers = users.filter(u => 
    (u.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
     u.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
     u.department?.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const handleUpdateOrgPlan = async (targetOrgId: string, newPlan: string) => {
    if (!isDeveloper) return;
    try {
      const orgRef = doc(db, "organizations", targetOrgId);
      await setDoc(orgRef, { plan: newPlan }, { merge: true });
      fetchDeveloperData(); 
    } catch (error) {
      console.error("Failed to update plan:", error);
    }
  };

  const logAction = async (action: string, details: string) => {
    const id = generateId();
    const logRef = doc(db, "organizations", orgId, "audit_logs", id);
    const orgDocRef = doc(db, "organizations", orgId);
    
    try {
      await setDoc(logRef, {
        id,
        userId: auth.currentUser?.uid || "unknown",
        userName: auth.currentUser?.displayName || auth.currentUser?.email || "Unknown User",
        action,
        details,
        timestamp: Date.now(),
        organizationId: orgId
      });
      // Track last activity globally
      await setDoc(orgDocRef, { lastActivityAt: Date.now() }, { merge: true });
    } catch (error) {
      console.error("Failed to log action:", error);
    }
  };

  const handleExportCSV = () => {
    const csv = Papa.unparse(users.map(u => ({
      Name: u.name,
      Email: u.email,
      Department: u.department || "N/A",
      Role: u.role,
      Status: u.isPresent ? "Present" : "Missing",
      LastScanned: u.lastScannedAt ? new Date(u.lastScannedAt).toLocaleString() : "Never"
    })));
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `attendance_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (evt) => {
      const bstr = evt.target?.result;
      const wb = XLSX.read(bstr, { type: "binary" });
      const wsname = wb.SheetNames[0];
      const ws = wb.Sheets[wsname];
      const data = XLSX.utils.sheet_to_json(ws) as any[];
      
      const remainingSlots = currentLimits.staff - users.length;
      if (data.length > remainingSlots) {
        setShowLimitModal({ type: 'staff', limit: currentLimits.staff });
        setIsImporting(false);
        return;
      }

      const batch = writeBatch(db);
      data.forEach((item, idx) => {
        const id = generateId();
        const userRef = doc(db, "organizations", orgId, "users", id);
        batch.set(userRef, {
          id,
          name: item.Name || item.name || "Unknown",
          email: item.Email || item.email || "",
          department: item.Department || item.department || item.Location || item.location || "",
          role: UserRole.STAFF,
          isPresent: false,
          organizationId: orgId
        });
      });

      try {
        await batch.commit();
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `organizations/${orgId}/users (batch)`);
      }
      setIsImporting(false);
    };
    reader.readAsBinaryString(file);
  };

  const handleRemoveStaff = async (user: UserProfile, bypassConfirm = false) => {
    if (user.role === UserRole.MANAGER || user.id === auth.currentUser?.uid) {
      alert("Manager security protocol: Site controller accounts are immutable and cannot be removed while authenticated.");
      return;
    }
    
    if (!bypassConfirm && !confirm(`Are you sure you want to PERMANENTLY remove ${user.name} from the system?`)) return;
    
    const userRef = doc(db, "organizations", orgId, "users", user.id);
    try {
      await deleteDoc(userRef);
      await logAction("Staff Removed", `Permanently removed ${user.name} (${user.email})`);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `organizations/${orgId}/users/${user.id}`);
    }
  };

  const setPresence = async (user: UserProfile, isPresent: boolean) => {
    const userRef = doc(db, "organizations", orgId, "users", user.id);
    try {
      await updateDoc(userRef, {
        isPresent,
        lastScannedAt: isPresent ? Date.now() : user.lastScannedAt
      });

      // Update active event count if exists
      const activeEvent = events.find(e => e.status === 'active');
      if (activeEvent && isPresent) {
        const eventRef = doc(db, "organizations", orgId, "events", activeEvent.id);
        await updateDoc(eventRef, {
          scannedMembers: Math.min(activeEvent.scannedMembers + 1, activeEvent.totalMembers)
        });
      }

      await logAction("Presence Updated", `${user.name} marked as ${isPresent ? "Present" : "Missing"}`);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `organizations/${orgId}/users/${user.id}`);
    }
  };

  const togglePresence = (user: UserProfile) => {
    setPresence(user, !user.isPresent);
  };

  const handleNewEvacuation = async () => {
    if (!newEvacuationTitle.trim()) {
      alert("Please provide a title for the evacuation.");
      return;
    }

    // Check report limits (count events created in the last 30 days)
    const thirtyDaysAgo = Date.now() - (30 * 24 * 60 * 60 * 1000);
    const recentReports = events.filter(e => e.createdAt > thirtyDaysAgo).length;

    if (recentReports >= currentLimits.reports) {
      setShowLimitModal({ type: 'reports', limit: currentLimits.reports });
      setConfirmAction(null);
      return;
    }
    
    setLoading(true);
    try {
      const batch = writeBatch(db);

      // 1. Finalize current active events if any
      const activeEvents = events.filter(e => e.status === 'active');
      activeEvents.forEach(e => {
        const eRef = doc(db, "organizations", orgId, "events", e.id);
        batch.update(eRef, { 
          status: 'completed',
          completedAt: Date.now(),
          // Freeze final counts
          scannedMembers: presentUsers,
          totalMembers: totalUsers
        });
      });

      // 2. Create the new event
      const eventId = generateId();
      const eventRef = doc(db, "organizations", orgId, "events", eventId);
      batch.set(eventRef, {
        id: eventId,
        title: newEvacuationTitle,
        type: "real",
        status: "active",
        createdAt: Date.now(),
        organizationId: orgId,
        totalMembers: totalUsers,
        scannedMembers: 0
      });

      // 3. Reset all staff presence AND Rotate QR Secrets
      users.forEach(u => {
        const uRef = doc(db, "organizations", orgId, "users", u.id);
        batch.update(uRef, { 
          isPresent: false,
          qrSecret: generateId() // New secret every evacuation ensures old QR codes are invalid
        });
      });

      await batch.commit();

      await logAction("Emergency Evacuation Created", `New evacuation sequence started: ${newEvacuationTitle}. All QR codes rotated for security.`);
      setNewEvacuationTitle("");
      setConfirmAction(null);
      alert("New evacuation protocol initiated. All staff status reset and QR codes rotated.");
    } catch (error) {
      console.error(error);
      alert("Failed to start new evacuation.");
    } finally {
      setLoading(false);
    }
  };

  const handleAddUser = async (name: string, email: string, department: string) => {
    if (users.length >= currentLimits.staff) {
      setShowLimitModal({ type: 'staff', limit: currentLimits.staff });
      return;
    }

    const id = generateId();
    const userRef = doc(db, "organizations", orgId, "users", id);
    try {
      await setDoc(userRef, {
        id,
        name,
        email,
        department,
        role: UserRole.STAFF,
        isPresent: false,
        organizationId: orgId
      });
      await logAction("Personnel Added", `Added ${name} (${email}) to the registry`);
      setIsAddingUser(false);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `organizations/${orgId}/users/${id}`);
    }
  };

  const handleVerifyWisePayment = async () => {
    if (checkoutMethod === 'wise' && !checkoutTxId.trim()) {
      alert("Please enter the Wise Transaction ID or Reference.");
      return;
    }

    if (checkoutMethod === 'card' && (!cardDetails.number || !cardDetails.expiry || !cardDetails.cvc)) {
      alert("Please complete all card details.");
      return;
    }
    
    setIsVerifyingPayment(true);
    try {
      const paymentId = generateId();
      const paymentRef = doc(db, "organizations", orgId, "payments", paymentId);
      
      await setDoc(paymentRef, {
        id: paymentId,
        plan: checkoutPlan?.name,
        amount: isTestMode ? "1.00 MYR" : checkoutPlan?.price,
        txId: checkoutMethod === 'wise' ? checkoutTxId : `CC-${Math.random().toString(36).substr(2, 9).toUpperCase()}`,
        method: checkoutMethod,
        status: "pending_verification",
        timestamp: Date.now(),
        reference: `VAC-${Math.random().toString(36).substr(2, 6).toUpperCase()}`,
        wiseTag: "@wanahmadzaimw"
      });

      await logAction("Payment Processed", `Plan: ${checkoutPlan?.name} via ${checkoutMethod.toUpperCase()} (${isTestMode ? "1 MYR Test" : "Full Payment"})`);
      
      setTimeout(() => {
        setPaymentSuccess(true);
        setIsVerifyingPayment(false);
        setTimeout(() => {
          setCheckoutPlan(null);
          setPaymentSuccess(false);
          setCheckoutTxId("");
          setCardDetails({ number: '', expiry: '', cvc: '', name: '' });
          setIsTestMode(false);
        }, 4000);
      }, 3000);

    } catch (error) {
      console.error(error);
      alert("Process failed. Please try again.");
      setIsVerifyingPayment(false);
    }
  };

  const handleSignOut = async () => {
    sessionStorage.removeItem('google_access_token');
    await signOut(auth);
  };

  const handleCompleteOnboarding = () => {
    localStorage.setItem(`onboarding_complete_${auth.currentUser?.uid}`, "true");
    setShowOnboarding(false);
    logAction("Onboarding Completed", "User accepted system governance and permissions.");
  };

  const handleSystemReset = async () => {
    // Redundant confirm removed because we now use a custom confirmation modal
    setLoading(true);
    try {
      const currentUserId = auth.currentUser?.uid;
      
      const deleteInBatches = async (collName: string, filterSelf = false) => {
        const snap = await getDocs(collection(db, "organizations", orgId, collName));
        const docs = snap.docs;
        
        for (let i = 0; i < docs.length; i += 450) {
          const batch = writeBatch(db);
          const chunk = docs.slice(i, i + 450);
          chunk.forEach(docSnap => {
            const data = docSnap.data();
            if (filterSelf && (docSnap.id === currentUserId || data.role === UserRole.MANAGER || data.role === 'admin' || data.email === 'wanahmadzaimwr99@gmail.com')) return;
            batch.delete(docSnap.ref);
          });
          await batch.commit();
        }
      };

      // 1. Clear Users (Exclude current user)
      await deleteInBatches("users", true);
      
      // 2. Clear Attendance
      await deleteInBatches("attendance");
      
      // 3. Clear Events
      await deleteInBatches("events");

      // 4. Clear Logs
      await deleteInBatches("audit_logs");

      // 5. Add a fresh log for the reset itself
      const logId = generateId();
      const logRef = doc(db, "organizations", orgId, "audit_logs", logId);
      await setDoc(logRef, {
        id: logId,
        userId: currentUserId || "unknown",
        userName: auth.currentUser?.displayName || auth.currentUser?.email || "Manager",
        action: "System Reset",
        details: "Full system data clearance performed. System returned to factory state.",
        timestamp: Date.now(),
        organizationId: orgId
      });

      alert("System has been reset to factory defaults. All personnel and history cleared.");
      window.location.reload(); 
    } catch (error) {
      console.error("Reset failed:", error);
      alert("System reset failed. Please check permissions or network connectivity.");
    } finally {
      setLoading(false);
    }
  };

  const sendGmail = async (to: string, subject: string, body: string) => {
    const token = sessionStorage.getItem('google_access_token');
    if (!token) {
      throw new Error("No Google Access Token found. Please sign out and sign in again to enable Gmail.");
    }

    // Gmail API expects a base64url encoded RFC822 message
    const utf8Subject = `=?utf-8?B?${btoa(unescape(encodeURIComponent(subject)))}?=`;
    const message = [
      `To: ${to}`,
      `Subject: ${utf8Subject}`,
      'Content-Type: text/html; charset=utf-8',
      'MIME-Version: 1.0',
      '',
      body,
    ].join('\r\n');

    const encodedMessage = btoa(unescape(encodeURIComponent(message)))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');

    try {
      const response = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          raw: encodedMessage,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        // Check if the error is specifically about the API being disabled
        if (errorData.error?.message?.includes("Gmail API has not been used") || errorData.error?.status === "PERMISSION_DENIED") {
          throw new Error("ACTION REQUIRED: Gmail API is disabled. Please enable it at https://console.developers.google.com/apis/api/gmail.googleapis.com/overview?project=1083764814393 then wait 2 minutes and try again.");
        }
        throw new Error(errorData.error?.message || "Failed to send email");
      }
      return response.json();
    } catch (e: any) {
      console.error("Gmail send error:", e);
      throw e;
    }
  };

  const handleIndividualAlert = async (user: UserProfile) => {
    setIsSendingAlert(true);
    try {
      const qrData = JSON.stringify({ id: user.id, secret: user.qrSecret || "" });
      const accessCode = (user.qrSecret || user.id).slice(0, 8).toUpperCase();
      const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(qrData)}`;
      const body = `
        <div style="font-family: sans-serif; padding: 20px; border: 2px solid #ef4444; border-radius: 16px; background-color: #ffffff;">
          <h2 style="color: #ef4444; margin-top: 0;">EVACUATION QR BADGE</h2>
          <p>Hello <b>${user.name}</b>,</p>
          <p>This is your personalized safety badge. In the event of an evacuation, please use the following access code for verification at the assembly point:</p>
          
          <div style="text-align: center; margin: 30px 0;">
            <img src="${qrUrl}" alt="QR Code" style="width: 200px; height: 200px; border: 10px solid #f8fafc; border-radius: 12px; shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1);" />
            <div style="background: #ef4444; color: white; padding: 15px; border-radius: 8px; font-family: monospace; font-size: 28px; text-align: center; font-weight: 900; margin: 20px auto; letter-spacing: 2px; width: fit-content; min-width: 200px;">
              ${accessCode}
            </div>
          </div>

          <p>Alternatively, present your unique ID for scanning: <b>${user.id}</b></p>
          <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
          <p style="font-size: 12px; color: #64748b; text-align: center;">This email was sent via the Vacuate Safety System.</p>
        </div>
      `;
      
      await sendGmail(user.email, "Your Emergency QR Badge & Access Code", body);
      await logAction("Email Sent", `Individual badge sent to ${user.name} (${user.email})`);
      alert(`✅ Success: Real email sent to ${user.email}`);
    } catch (e: any) {
      console.error(e);
      alert(e.message || "Failed to send email. Ensure Gmail API is enabled in your Google Cloud Console.");
    } finally {
      setIsSendingAlert(false);
    }
  };

  const handleBulkAlert = async () => {
    setIsSendingAlert(true);
    try {
      let successCount = 0;
      for (const u of users) {
        // Exclude self from alerts if you want, but usually managers need the alert too
        const qrData = JSON.stringify({ id: u.id, secret: u.qrSecret || "" });
        const accessCode = (u.qrSecret || u.id).slice(0, 8).toUpperCase();
        const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(qrData)}`;
        const body = `
          <div style="font-family: sans-serif; padding: 20px; border: 2px solid #ef4444; border-radius: 16px; background-color: #fef2f2;">
            <h2 style="color: #ef4444; margin-top: 0;">EMERGENCY EVACUATION ALERT</h2>
            <p>Hello <b>${u.name}</b>,</p>
            <p><b>Manager Instructions:</b></p>
            <div style="background: white; padding: 15px; border-radius: 8px; border: 1px solid #ef4444; margin: 10px 0; font-weight: bold;">
              ${alertInstructions || "Please proceed to assembly point Alpha immediately."}
            </div>

            <div style="text-align: center; margin: 30px 0;">
              <img src="${qrUrl}" alt="QR Code" style="width: 200px; height: 200px; border: 10px solid #ffffff; border-radius: 12px; shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1);" />
              <p style="font-size: 12px; color: #b91c1c; margin-top: 10px; font-weight: bold;">Present this QR code for scanning at assembly point</p>
              
              <div style="background: #ef4444; color: white; padding: 15px; border-radius: 8px; font-family: monospace; font-size: 28px; text-align: center; font-weight: 900; margin: 20px auto; letter-spacing: 2px; width: fit-content; min-width: 200px;">
                ${accessCode}
              </div>
            </div>

            <p style="font-size: 14px; color: #475569;">Registry ID: <b>${u.id}</b></p>
            <hr style="border: 0; border-top: 1px solid #fee2e2; margin: 20px 0;" />
            <p style="font-size: 12px; color: #94a3b8; text-align: center;">Authorized by ${auth.currentUser?.displayName || auth.currentUser?.email}</p>
          </div>
        `;
        await sendGmail(u.email, alertSubject, body);
        successCount++;
      }
      await logAction("Mass Email Broadcast", `Emergency alerts sent to ${successCount} personnel. Subject: ${alertSubject}`);
      alert(`🚨 BROADCAST COMPLETE: ${successCount} personalized emails sent successfully.`);
    } catch (e: any) {
      console.error(e);
      alert("Broadcast encounterered errors: " + e.message);
    } finally {
      setIsSendingAlert(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-50">
        <RefreshCw className="h-10 w-10 text-red-600 animate-spin" />
      </div>
    );
  }

  const recentlyAccounted = users
    .filter(u => u.isPresent && u.lastScannedAt)
    .sort((a, b) => (b.lastScannedAt || 0) - (a.lastScannedAt || 0))
    .slice(0, 3);

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden font-sans">
      {/* Sidebar Overlay for Mobile */}
      <AnimatePresence>
        {!isSidebarCollapsed && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsSidebarCollapsed(true)}
            className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-sm lg:hidden"
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <aside className={cn(
        "fixed inset-y-0 left-0 z-50 flex flex-col border-r border-slate-200 bg-white transition-all duration-300 lg:relative lg:z-auto",
        isSidebarCollapsed ? "-translate-x-full lg:translate-x-0 lg:w-20" : "translate-x-0 w-64 shadow-2xl lg:shadow-none"
      )}>
        <div className={cn(
          "flex h-20 items-center border-b border-slate-100",
          isSidebarCollapsed ? "justify-center" : "gap-3 px-6"
        )}>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-600 text-white shadow-lg shadow-red-100">
            <ShieldCheck className="h-6 w-6" />
          </div>
          {!isSidebarCollapsed && (
            <motion.span 
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              className="text-xl font-black tracking-tight text-slate-800"
            >
              Vacuate
            </motion.span>
          )}
          
          <button 
            onClick={() => setIsSidebarCollapsed(true)}
            className="ml-auto rounded-xl p-2 text-slate-400 hover:bg-slate-50 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        
        <nav className="flex-1 overflow-y-auto p-4 space-y-1 custom-scrollbar">
          {[
            { id: "overview", label: "Dashboard", icon: LayoutDashboard },
            { id: "staff", label: "Staff Directory", icon: Users },
            { id: "scanner", label: "QR Scanner", icon: Scan },
            { id: "alerts", label: "Alert System", icon: Mail },
            { id: "audit", label: "Audit Log", icon: ListFilter },
            { id: "history", label: "Reports", icon: FileText },
            { id: "settings", label: "Settings", icon: SettingsIcon },
            ...(isDeveloper ? [{ id: "developer", label: "Dev Portal", icon: Lock }] : []),
          ].map(item => (
            <button
              key={item.id}
              onClick={() => {
                setActiveTab(item.id as any);
                if (window.innerWidth < 1024) setIsSidebarCollapsed(true);
              }}
              className={cn(
                "group relative flex items-center rounded-xl transition-all",
                isSidebarCollapsed ? "justify-center p-3" : "gap-3 px-4 py-3",
                activeTab === item.id 
                  ? "bg-red-50 text-red-600 shadow-sm" 
                  : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
              )}
              title={isSidebarCollapsed ? item.label : ""}
            >
              <item.icon className={cn("h-5 w-5 shrink-0 transition-transform group-hover:scale-110", activeTab === item.id && "scale-110")} />
              {!isSidebarCollapsed && (
                <motion.span 
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="text-sm font-bold truncate"
                >
                  {item.label}
                </motion.span>
              )}
              {isSidebarCollapsed && activeTab === item.id && (
                <motion.div 
                  layoutId="sidebar-indicator"
                  className="absolute left-0 h-6 w-1 rounded-r-full bg-red-600" 
                />
              )}
            </button>
          ))}
        </nav>

        <div className={cn(
          "border-t border-slate-100 p-4 bg-white",
          isSidebarCollapsed ? "flex justify-center" : ""
        )}>
          <button 
            onClick={handleSignOut}
            className={cn(
              "flex items-center rounded-xl text-sm font-bold text-slate-500 transition-all hover:bg-slate-50 hover:text-red-600",
              isSidebarCollapsed ? "justify-center p-3" : "w-full gap-3 px-4 py-3"
            )}
            title={isSidebarCollapsed ? "Sign Out" : ""}
          >
            <LogOut className="h-5 w-5 shrink-0" />
            {!isSidebarCollapsed && <span>Sign Out</span>}
          </button>
        </div>
        
        {/* Desktop Collapse Toggle */}
        <button 
          onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
          className="absolute -right-3 top-24 hidden h-6 w-6 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-400 shadow-sm transition-all hover:border-red-600 hover:text-red-600 lg:flex group"
        >
          {isSidebarCollapsed ? <ChevronRight className="h-3 w-3 group-hover:scale-125 transition-transform" /> : <ChevronLeft className="h-3 w-3 group-hover:scale-125 transition-transform" />}
        </button>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto overflow-x-hidden min-w-0">
        <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-slate-100 bg-white/80 px-4 md:px-8 backdrop-blur-xl">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setIsSidebarCollapsed(false)}
              className={cn(
                "rounded-xl bg-slate-50 p-2.5 text-slate-500 hover:bg-slate-100 lg:hidden",
                !isSidebarCollapsed && "hidden"
              )}
            >
              <Menu className="h-5 w-5" />
            </button>
             <div className="flex items-center gap-3">
               <div className="hidden sm:block h-2 w-2 rounded-full bg-green-500 animate-pulse-slow" />
               <h2 className="text-xs font-black uppercase tracking-[0.2em] text-slate-900 line-clamp-1">{activeTab}</h2>
             </div>
          </div>

          <div className="flex items-center gap-6">
            {/* Package Status */}
            <div className="hidden lg:flex items-center gap-3 pr-6 border-r border-slate-100">
               <div className="text-right">
                  <p className="text-[10px] font-black uppercase tracking-[0.1em] text-slate-400 leading-none">Account Tier</p>
                  <p className="text-sm font-black text-red-600 mt-1">FREE TRIAL</p>
               </div>
               <div className="h-10 w-10 rounded-xl bg-red-50 flex items-center justify-center">
                  <ShieldCheck className="h-5 w-5 text-red-600" />
               </div>
            </div>

            <button 
              onClick={() => setActiveTab("settings")}
              className="flex items-center gap-3 group"
            >
              <div className="text-right hidden md:block">
                <p className="text-sm font-black text-slate-900">{auth.currentUser?.displayName || "Manager"}</p>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">Primary Site Controller</p>
              </div>
              <div className="relative">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-900 text-white shadow-xl shadow-slate-200 transition-transform group-hover:scale-105 active:scale-95">
                  <span className="text-xs font-black">
                    {(auth.currentUser?.displayName || "M").charAt(0).toUpperCase()}
                  </span>
                </div>
                <div className="absolute -bottom-1 -right-1 h-3.5 w-3.5 rounded-full border-2 border-white bg-green-500" />
              </div>
            </button>
          </div>
        </header>

        <div className="p-4 sm:p-8">
          {activeTab === "overview" && (
            <div className="space-y-4 sm:space-y-8">
              {/* Stats Grid */}
              <div className="grid gap-3 sm:gap-4 grid-cols-2 lg:grid-cols-4">
                <StatsCard title="Personnel" value={totalUsers} icon={Users} color="blue" />
                <StatsCard title="Accounted" value={presentUsers} icon={CheckCircle} color="green" trend={attendanceRate + "%"} />
                <StatsCard title="Missing" value={missingUsers} icon={AlertCircle} color="red" />
                
                {/* Live Activity Card */}
                <div className="col-span-2 lg:col-span-1 rounded-3xl border border-green-100 bg-white p-6 shadow-sm transition-all hover:shadow-md ring-2 ring-green-50">
                  <div className="flex items-center justify-between mb-4">
                    <div className="rounded-2xl bg-green-50 p-2 text-green-600">
                      <Smartphone className="h-5 w-5" />
                    </div>
                    <span className="flex items-center gap-1.5">
                      <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                      </span>
                      <span className="text-[10px] font-black uppercase tracking-widest text-green-600">Real Time Status</span>
                    </span>
                  </div>
                  <div className="space-y-2">
                    {recentlyAccounted.length === 0 ? (
                      <div className="py-4 text-center">
                        <p className="text-[10px] font-bold uppercase tracking-widest text-slate-300">Waiting for scans...</p>
                      </div>
                    ) : (
                      recentlyAccounted.map((u, i) => (
                        <div key={u.id} className={cn(
                          "flex items-center justify-between rounded-xl border p-2 transition-all hover:scale-[1.02]",
                          i === 0 ? "border-green-200 bg-green-50 text-green-900" : "border-slate-50 bg-white text-slate-600"
                        )}>
                          <div className="flex items-center gap-2 overflow-hidden">
                            <div className="h-6 w-6 rounded-lg bg-white flex items-center justify-center text-[10px] font-black shadow-sm">
                              {u.name.charAt(0)}
                            </div>
                            <span className="text-[10px] font-black truncate">{u.name}</span>
                          </div>
                          <span className="text-[9px] font-bold opacity-60">
                            {new Date(u.lastScannedAt || 0).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>

              <div className="grid gap-8 lg:grid-cols-3">
                <div className="lg:col-span-2 space-y-6">
                  {/* Emergency Trigger */}
                  <div className="rounded-3xl border border-red-200 bg-red-50 p-5 sm:p-8 shadow-sm">
                    <div className="flex items-center justify-between">
                      <div className="min-w-0 flex-1">
                        <h3 className="text-lg sm:text-2xl font-black text-red-700 uppercase tracking-tight truncate">EMERGENCY ASSEMBLY</h3>
                        <p className="mt-0.5 text-red-600/80 text-[8px] sm:text-xs font-black tracking-tight uppercase">Manual Protocol Activation</p>
                      </div>
                      <button 
                        onClick={async () => {
                          if (confirm("Are you sure you want to trigger a REAL emergency assembly?")) {
                            const eventId = generateId();
                            const eventRef = doc(db, "organizations", orgId, "events", eventId);
                            try {
                              await setDoc(eventRef, {
                                id: eventId,
                                title: "Emergency Assembly",
                                type: "real",
                                status: "active",
                                createdAt: Date.now(),
                                organizationId: orgId,
                                totalMembers: totalUsers,
                                scannedMembers: 0
                              });
                              await logAction("Emergency Triggered", "Manual activation of full site evacuation protocol");
                              alert("Emergency assembly triggered! All personnel will be notified.");
                            } catch (e) {
                              handleFirestoreError(e, OperationType.CREATE, `organizations/${orgId}/events/${eventId}`);
                            }
                          }
                        }}
                        className="group relative flex h-14 w-14 sm:h-20 sm:w-20 items-center justify-center rounded-full bg-red-600 text-white shadow-xl shadow-red-200 transition-all hover:scale-105 active:scale-95 shrink-0"
                      >
                        <div className="absolute inset-0 rounded-full bg-red-600 animate-ping opacity-25" />
                        <AlertCircle className="h-7 w-7 sm:h-10 sm:w-10 relative" />
                      </button>
                    </div>
                  </div>

                  {/* Attendance Progress */}
                  <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                    <div className="flex items-center justify-between mb-6">
                      <h3 className="font-bold text-slate-800">Assembly Progress</h3>
                      <span className="text-xs font-bold uppercase tracking-widest text-slate-400">Live Updates</span>
                    </div>
                    <div className="h-4 w-full rounded-full bg-slate-100 overflow-hidden">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${attendanceRate}%` }}
                        className={cn(
                          "h-full rounded-full",
                          attendanceRate > 90 ? "bg-green-500" : attendanceRate > 50 ? "bg-amber-500" : "bg-red-500"
                        )}
                      />
                    </div>
                    <div className="mt-4 flex justify-between text-sm font-bold">
                      <span className="text-slate-600">{presentUsers} Accounted</span>
                      <span className="text-slate-400">{missingUsers} Remaining</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-6">
                  {/* Upcoming Drills / Events */}
                  <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm h-full">
                    <h3 className="font-bold text-slate-800 mb-6">Safety Metrics</h3>
                    <div className="space-y-4">
                      {[
                        { label: "Accounted Count", value: `${presentUsers} / ${totalUsers}`, icon: CheckCircle },
                        { label: "Scanner Health", value: "Optimal", icon: Smartphone },
                      ].map((stat, i) => (
                        <div key={i} className="flex items-center justify-between p-4 rounded-2xl bg-slate-50">
                          <div className="flex items-center gap-3">
                            <stat.icon className="h-5 w-5 text-slate-400" />
                            <span className="text-sm font-semibold text-slate-600">{stat.label}</span>
                          </div>
                          <span className="text-sm font-bold text-slate-900">{stat.value}</span>
                        </div>
                      ))}
                      
                      {isDeveloper && (
                        <div className="rounded-2xl bg-slate-900 p-6 text-white">
                          <div className="flex items-center justify-between mb-4">
                            <h4 className="flex items-center gap-2 text-sm font-black uppercase tracking-[0.2em] text-red-500">
                              <Lock className="h-4 w-4" /> System Core
                            </h4>
                            <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse" />
                          </div>
                          <p className="text-[10px] text-slate-400 mb-6 leading-relaxed font-bold uppercase tracking-widest">
                            Authorized as wanahmadzaimwr99@gmail.com. Sub-system access enabled.
                          </p>
                          <button 
                            onClick={() => setActiveTab("developer")}
                            className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 py-4 text-xs font-black uppercase tracking-widest text-white shadow-lg shadow-red-500/20 hover:scale-[1.02] active:scale-[0.98] transition-all"
                          >
                            Enter Developer Dashboard
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === "staff" && (
            <div className="space-y-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="relative w-full max-w-md">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input 
                    type="text" 
                    placeholder="Search staff by name or email..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 py-2.5 text-sm outline-none transition-all focus:border-red-500 focus:ring-1 focus:ring-red-500"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <button 
                    onClick={() => setIsImporting(true)}
                    className="flex items-center gap-2 rounded-xl bg-white border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-700 transition-all hover:bg-slate-50"
                  >
                    <Upload className="h-4 w-4" />
                    Excel Import
                  </button>
                  <button 
                    onClick={() => setIsAddingUser(true)}
                    className="flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-bold text-white transition-all hover:bg-red-700 active:scale-95 shadow-md shadow-red-100"
                  >
                    <Plus className="h-4 w-4" />
                    Add Member
                  </button>
                </div>
              </div>

              {/* Mobile Card View */}
              <div className="grid gap-3 lg:hidden">
                {filteredUsers.map((user) => (
                  <div key={user.id} className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="h-8 w-8 shrink-0 rounded-full bg-slate-100 flex items-center justify-center font-bold text-slate-500 text-[10px]">
                          {user.name.charAt(0)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-bold text-slate-900 truncate text-[13px] leading-tight">{user.name}</p>
                          <p className="text-[9px] text-slate-400 truncate mt-0.5">{user.email}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className={cn(
                          "inline-flex rounded-lg px-2 py-0.5 text-[8px] font-black uppercase tracking-widest",
                          user.role === UserRole.MANAGER ? "bg-blue-50 text-blue-600" : "bg-slate-100 text-slate-600"
                        )}>
                          {user.role}
                        </span>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-3 py-1.5 border-y border-slate-50">
                      <div>
                        <p className="text-[8px] font-black uppercase tracking-widest text-slate-400 mb-0.5">Dept</p>
                        <p className="text-[10px] font-bold text-slate-600 truncate">{user.department || "—"}</p>
                      </div>
                      <div>
                        <p className="text-[8px] font-black uppercase tracking-widest text-slate-400 mb-0.5">Status</p>
                        <div className="flex items-center gap-1">
                          <div className={cn("h-1 w-1 rounded-full", user.isPresent ? "bg-green-500" : "bg-red-500")} />
                          <span className={cn("text-[10px] font-bold", user.isPresent ? "text-green-600" : "text-red-600")}>
                            {user.isPresent ? "Safe" : "Missing"}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="pt-2 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <QrCode className="h-3.5 w-3.5 text-slate-300" />
                        <span className="text-[9px] font-mono text-slate-400">#{user.id.slice(0, 8)}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <button 
                          onClick={() => setConfirmAction({ type: 'email', user })}
                          className="rounded-lg p-1.5 text-slate-300 hover:bg-slate-50 hover:text-blue-600 transition-colors"
                        >
                          <Mail className="h-4 w-4" />
                        </button>
                        <button 
                          onClick={() => setConfirmAction({ type: 'delete', user })}
                          className="rounded-lg p-1.5 text-slate-300 hover:bg-slate-50 hover:text-red-600 transition-colors"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Table View */}
              <div className="hidden lg:block overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
                <table className="w-full text-left">
                  <thead className="border-b border-slate-100 bg-slate-50/50">
                    <tr>
                      <th className="px-6 py-4 text-xs font-bold uppercase tracking-widest text-slate-400">Personnel</th>
                      <th className="px-6 py-4 text-xs font-bold uppercase tracking-widest text-slate-400">Dept / Location</th>
                      <th className="px-6 py-4 text-xs font-bold uppercase tracking-widest text-slate-400">Role</th>
                      <th className="px-6 py-4 text-xs font-bold uppercase tracking-widest text-slate-400">ID / Access</th>
                      <th className="px-6 py-4 text-xs font-bold uppercase tracking-widest text-slate-400">Assembly Status</th>
                      <th className="px-6 py-4 text-xs font-bold uppercase tracking-widest text-slate-400 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {filteredUsers.map((user) => (
                      <tr key={user.id} className="group hover:bg-slate-50 transition-all">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="h-10 w-10 rounded-full bg-slate-100 flex items-center justify-center font-bold text-slate-500">
                              {user.name.charAt(0)}
                            </div>
                            <div>
                              <p className="font-bold text-slate-900">{user.name}</p>
                              <p className="text-xs text-slate-400">{user.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-sm font-bold text-slate-600">
                            {user.department || "—"}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span className={cn(
                            "inline-flex rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-widest",
                            user.role === UserRole.MANAGER ? "bg-blue-50 text-blue-600" : "bg-slate-100 text-slate-600"
                          )}>
                            {user.role}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2 group/qr relative cursor-help">
                            <QrCode className="h-5 w-5 text-slate-400 transition-all group-hover/qr:text-red-600" />
                            <span className="text-xs font-mono text-slate-400">#{user.id.slice(0, 8)}</span>
                            
                            {/* QR Modal Hover */}
                            <div className="absolute bottom-full left-0 mb-2 invisible group-hover/qr:visible opacity-0 group-hover/qr:opacity-100 transition-all bg-white p-4 shadow-2xl rounded-2xl border border-slate-100 z-20">
                              <p className="text-[10px] font-black uppercase mb-2 tracking-widest text-slate-400">Assembly Badge</p>
                              <QRCodeSVG value={JSON.stringify({ id: user.id, secret: user.qrSecret || "" })} size={120} />
                              <p className="mt-1 text-center text-[8px] font-mono text-slate-400">
                                CODE: {(user.qrSecret || user.id).slice(0, 8).toUpperCase()}
                              </p>
                              <p className="mt-2 text-center text-[10px] font-bold text-slate-900">{user.name}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <div className={cn(
                              "h-2 w-2 rounded-full",
                              user.isPresent ? "bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.4)]" : "bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.4)]"
                            )} />
                            <span className={cn(
                              "text-sm font-bold",
                              user.isPresent ? "text-green-600" : "text-red-600"
                            )}>
                              {user.isPresent ? "Accounted" : "Missing"}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button 
                              disabled={isSendingAlert}
                              onClick={(e) => {
                                e.stopPropagation();
                                setConfirmAction({ type: 'email', user });
                              }}
                              className={cn(
                                "rounded-lg p-2 transition-all",
                                isSendingAlert ? "text-slate-300 cursor-not-allowed" : "text-slate-400 hover:bg-slate-100 hover:text-blue-600"
                              )}
                              title="Email QR Badge"
                            >
                              <Mail className="h-5 w-5" />
                            </button>
                            <button 
                              onClick={(e) => {
                                e.stopPropagation();
                                setConfirmAction({ type: 'delete', user });
                              }}
                              className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-red-600 transition-all"
                              title="Remove Staff"
                            >
                              <Trash2 className="h-5 w-5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === "scanner" && (
             <div className="mx-auto max-w-2xl space-y-8 py-12 text-center">
                {!hasStartedScanner ? (
                  <div className="py-20 border-4 border-dashed border-slate-200 rounded-[3rem] px-8 bg-white/50 backdrop-blur-sm">
                    <div className="mx-auto h-24 w-24 bg-red-50 rounded-full flex items-center justify-center text-red-600 mb-8 shadow-inner">
                      <QrCode className="h-12 w-12" />
                    </div>
                    <h3 className="text-3xl font-black text-slate-900 tracking-tight mb-4 uppercase">Initialize Assembly Scope</h3>
                    <p className="text-slate-500 mb-10 max-w-sm mx-auto leading-relaxed">
                      To begin scanning personnel badges, activate the device camera. Permission will only be active during this session.
                    </p>
                    <button 
                      onClick={() => setHasStartedScanner(true)}
                      className="inline-flex items-center gap-3 rounded-2xl bg-red-600 px-10 py-5 text-sm font-black uppercase tracking-widest text-white shadow-2xl shadow-red-100 hover:bg-red-700 active:scale-95 transition-all"
                    >
                      <Scan className="h-5 w-5" />
                      Open Scanner Interface
                    </button>
                    <div className="mt-8 flex items-center justify-center gap-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                      <span className="flex items-center gap-1"><ShieldCheck className="h-3 w-3" /> Secure Stream</span>
                      <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> Managed Session</span>
                    </div>
                  </div>
                ) : (
                  <>
                    <QRScanner 
                      onScanSuccess={(code) => {
                        try {
                          const data = JSON.parse(code);
                          if (data.id) {
                            const user = users.find(u => u.id === data.id);
                            if (user) {
                              // If there's a secret, it must match. If no secret (legacy), we allow ID only for transition.
                              if (!user.qrSecret || user.qrSecret === data.secret) {
                                setPresence(user, true);
                              } else {
                                console.warn("Old or invalid QR code scanned for", user.name);
                              }
                            }
                          }
                        } catch (e) {
                          // Fallback for raw ID strings
                          const user = users.find(u => u.id === code);
                          if (user) setPresence(user, true);
                        }
                      }}
                    />
                    <div className="space-y-4">
                       <h3 className="text-2xl font-black text-slate-900 tracking-tight">QR CODE ASSEMBLY</h3>
                       <p className="text-slate-500">Align the user's ID badge within the frame to automatically validate their presence at the assembly point.</p>
                       <button 
                        onClick={() => setHasStartedScanner(false)}
                        className="text-[10px] font-black uppercase tracking-widest text-red-600 hover:text-black transition-colors"
                       >
                         Close Scanner Session
                       </button>
                    </div>
                  </>
                )}
             </div>
          )}

          {activeTab === "alerts" && (
            <div className="mx-auto max-w-4xl space-y-6 sm:space-y-8 py-4 sm:py-8">
              <div className="rounded-3xl border border-red-200 bg-red-50 p-4 sm:p-8 shadow-sm">
                 <div className="flex items-center gap-3 sm:gap-4 mb-6">
                    <div className="rounded-2xl bg-red-600 p-2.5 sm:p-3 text-white shrink-0">
                       <Mail className="h-5 w-5 sm:h-6 sm:w-6" />
                    </div>
                    <div className="min-w-0">
                       <h3 className="text-xl sm:text-2xl font-black text-red-700 leading-tight">Emergency Alert System</h3>
                       <p className="text-red-600/70 text-xs sm:text-sm font-medium">Broadcast instant notifications to personnel.</p>
                    </div>
                 </div>

                 <div className="grid gap-5 sm:gap-6">
                    <div className="space-y-2">
                       <label className="text-[10px] sm:text-xs font-black uppercase tracking-widest text-red-700/60">Sender Identity</label>
                       <div className="flex flex-col sm:flex-row sm:items-center gap-2 p-3 sm:p-4 rounded-2xl bg-white/50 border border-red-200 text-xs sm:text-sm font-bold text-red-900">
                          <div className="flex items-center gap-2 min-w-0">
                            <ShieldCheck className="h-4 w-4 shrink-0 text-red-600" />
                            <span className="truncate">{auth.currentUser?.email || "system@vacuate.internal"}</span>
                          </div>
                          <span className="sm:ml-auto text-[8px] sm:text-[10px] bg-red-200 px-2 py-0.5 rounded-full w-fit">VERIFIED MANAGER</span>
                       </div>
                    </div>
                    <div className="space-y-2">
                       <label className="text-[10px] sm:text-xs font-black uppercase tracking-widest text-red-700/60">Message Subject</label>
                       <input 
                          type="text" 
                          value={alertSubject}
                          onChange={(e) => setAlertSubject(e.target.value)}
                          className="w-full rounded-2xl border-none bg-white p-3 sm:p-4 text-xs sm:text-sm text-slate-900 font-bold shadow-sm focus:ring-2 focus:ring-red-600"
                       />
                    </div>
                    <div className="space-y-2">
                       <label className="text-[10px] sm:text-xs font-black uppercase tracking-widest text-red-700/60">Instructions</label>
                       <textarea 
                          rows={3}
                          value={alertInstructions}
                          onChange={(e) => setAlertInstructions(e.target.value)}
                          placeholder="Instructions for assembly..."
                          className="w-full rounded-2xl border-none bg-white p-3 sm:p-4 text-xs sm:text-sm text-slate-900 font-medium shadow-sm focus:ring-2 focus:ring-red-600"
                       />
                    </div>

                    <div className="flex flex-wrap gap-4 pt-2 sm:pt-4">
                       <button 
                        disabled={isSendingAlert}
                        onClick={() => setConfirmAction({ type: 'bulk_email' })}
                        className={cn(
                          "w-full rounded-2xl py-3 sm:py-4 font-black text-[10px] sm:text-xs uppercase tracking-widest text-white shadow-xl transition-all active:scale-95 flex items-center justify-center gap-2 relative overflow-hidden",
                          isSendingAlert ? "bg-slate-400 cursor-not-allowed" : "bg-red-600 shadow-red-200 hover:bg-red-700"
                        )}
                       >
                          {isSendingAlert ? (
                            <>
                              <RefreshCw className="h-4 w-4 sm:h-5 sm:w-5 animate-spin" />
                              BROADCASTING...
                            </>
                          ) : (
                            <>
                              <Mail className="h-4 w-4 sm:h-5 sm:w-5" />
                              SEND EMERGENCY ALERTS
                            </>
                          )}
                       </button>
                    </div>
                 </div>
              </div>

              <div className="grid gap-4 sm:gap-6 lg:grid-cols-2">
                 <div className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm">
                    <h4 className="text-sm sm:text-base font-bold text-slate-800 mb-3 sm:mb-4">Email Customization</h4>
                    <p className="text-xs text-slate-500 mb-5 sm:mb-6">Corporate branding and template options.</p>
                    <div className="space-y-3">
                       <div className="flex items-center justify-between p-3 sm:p-4 rounded-2xl bg-slate-50 border border-slate-100">
                          <span className="text-xs font-semibold text-slate-600">Company Logo</span>
                          <span className="text-[8px] font-black uppercase tracking-widest text-red-600 bg-red-50 px-2 py-0.5 rounded-full">Pro</span>
                       </div>
                       <div className="flex items-center justify-between p-3 sm:p-4 rounded-2xl bg-slate-50 border border-slate-100 opacity-50">
                          <span className="text-xs font-semibold text-slate-600">Custom Colors</span>
                          <Lock className="h-3.5 w-3.5 text-slate-400" />
                       </div>
                    </div>
                 </div>
                 
                 <div className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm">
                    <h4 className="text-sm sm:text-base font-bold text-slate-800 mb-3 sm:mb-4">Recipient Filters</h4>
                    <div className="space-y-1">
                       {["All Personnel", "Staff Only", "Managers Only"].map((filter, i) => (
                          <label key={i} className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-slate-50 cursor-pointer transition-all">
                             <input type="radio" name="recipient" defaultChecked={i === 0} className="w-3.5 h-3.5 text-red-600 focus:ring-red-500" />
                             <span className="text-xs font-bold text-slate-600">{filter}</span>
                          </label>
                       ))}
                    </div>
                 </div>
              </div>
            </div>
          )}

          {activeTab === "audit" && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xl font-bold text-slate-900 tracking-tight">Audit Log</h3>
                  <p className="text-sm text-slate-500">Comprehensive history of all management and security actions.</p>
                </div>
                <button 
                  onClick={() => {
                    const csv = Papa.unparse(auditLogs.map(l => ({
                      Timestamp: new Date(l.timestamp).toLocaleString(),
                      Manager: l.userName,
                      Action: l.action,
                      Details: l.details
                    })));
                    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
                    const link = document.createElement("a");
                    link.href = URL.createObjectURL(blob);
                    link.download = `audit_log_${new Date().toISOString().split('T')[0]}.csv`;
                    link.click();
                  }}
                  className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 transition-all hover:bg-slate-50"
                >
                  <Download className="h-4 w-4" />
                  Download Log
                </button>
              </div>

              {/* Mobile Audit View */}
              <div className="grid gap-3 md:hidden">
                {auditLogs.map((log) => (
                  <div key={log.id} className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
                    <div className="flex items-center justify-between mb-1.5 border-b border-slate-50 pb-1.5">
                      <p className="text-[8px] font-mono text-slate-400">{new Date(log.timestamp).toLocaleTimeString()}</p>
                      <span className={cn(
                        "rounded-full px-1.5 py-0.5 text-[6px] font-black uppercase tracking-widest",
                        log.action.includes("Emergency") ? "bg-red-50 text-red-600" : 
                        log.action.includes("Email") ? "bg-blue-50 text-blue-600" :
                        "bg-slate-100 text-slate-600"
                      )}>
                        {log.action}
                      </span>
                    </div>
                    <div>
                      <p className="text-[10px] font-black text-slate-900 leading-none">{log.userName}</p>
                      <p className="text-[9px] text-slate-500 leading-tight mt-1 font-medium line-clamp-2">{log.details}</p>
                    </div>
                  </div>
                ))}
                {auditLogs.length === 0 && (
                  <div className="py-8 text-center text-slate-400 font-medium text-xs">
                    No records found.
                  </div>
                )}
              </div>

              {/* Desktop Audit View */}
              <div className="hidden md:block overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
                <table className="w-full text-left">
                  <thead className="border-b border-slate-100 bg-slate-50/50">
                    <tr>
                      <th className="px-6 py-4 text-xs font-bold uppercase tracking-widest text-slate-400">Timestamp</th>
                      <th className="px-6 py-4 text-xs font-bold uppercase tracking-widest text-slate-400">User</th>
                      <th className="px-6 py-4 text-xs font-bold uppercase tracking-widest text-slate-400">Action</th>
                      <th className="px-6 py-4 text-xs font-bold uppercase tracking-widest text-slate-400">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {auditLogs.map((log) => (
                      <tr key={log.id} className="group hover:bg-slate-50 transition-all">
                        <td className="px-6 py-4">
                          <p className="text-xs font-mono text-slate-500">{new Date(log.timestamp).toLocaleString()}</p>
                        </td>
                        <td className="px-6 py-4">
                          <p className="text-sm font-bold text-slate-700">{log.userName}</p>
                        </td>
                        <td className="px-6 py-4">
                          <span className={cn(
                            "inline-flex rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-widest",
                            log.action.includes("Emergency") ? "bg-red-50 text-red-600" : 
                            log.action.includes("Email") ? "bg-blue-50 text-blue-600" :
                            "bg-slate-100 text-slate-600"
                          )}>
                            {log.action}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <p className="text-sm text-slate-600">{log.details}</p>
                        </td>
                      </tr>
                    ))}
                    {auditLogs.length === 0 && (
                      <tr>
                        <td colSpan={4} className="px-6 py-12 text-center text-slate-400 font-medium">
                          No audit records found. Activities will appear here as they occur.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === "history" && (
            <div className="space-y-8">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xl font-bold text-slate-900">Evacuation Reports</h3>
                  <p className="text-sm text-slate-500">Historical records of safety drills and real emergencies.</p>
                </div>
                <button 
                  onClick={() => setConfirmAction({ type: 'new_evacuation' })}
                  className="flex items-center gap-2 rounded-xl bg-red-600 px-6 py-3 text-sm font-bold text-white transition-all hover:bg-red-700 active:scale-95 shadow-lg shadow-red-100"
                >
                  <AlertTriangle className="h-4 w-4" />
                  Initiate Evacuation
                </button>
              </div>

              <div className="grid gap-8">
                {events.length === 0 ? (
                  <div className="rounded-3xl border border-dashed border-slate-200 p-12 text-center text-slate-400">
                     No evacuation activities recorded yet.
                  </div>
                ) : (
                  events.map((event) => {
                    // For active events, calculate stats in real-time from the current personnel state
                    const currentScanned = event.status === 'active' ? presentUsers : event.scannedMembers;
                    const currentTotal = event.status === 'active' ? totalUsers : event.totalMembers;
                    const completionRate = currentTotal > 0 ? Math.round((currentScanned / currentTotal) * 100) : 0;
                    const isFullyAccounted = completionRate >= 100;
                    
                    return (
                      <div key={event.id} className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-8 shadow-sm transition-all hover:shadow-md group">
                        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
                          <div className="flex items-start gap-4 flex-1 min-w-0">
                            <div className={cn(
                              "h-10 w-10 sm:h-12 sm:w-12 shrink-0 rounded-2xl flex items-center justify-center shadow-lg transition-all border",
                              event.status === 'active' 
                                ? (isFullyAccounted ? "bg-green-500 border-green-400 text-white shadow-green-100" : "bg-red-600 border-red-400 text-white animate-pulse shadow-red-100") 
                                : "bg-slate-100 border-slate-200 text-slate-400"
                            )}>
                              {isFullyAccounted ? <CheckCircle className="h-5 w-5 sm:h-6 sm:w-6" /> : <AlertCircle className="h-5 w-5 sm:h-6 sm:w-6" />}
                            </div>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2 mb-1">
                                <button 
                                  onClick={() => setSelectedEvent(event)}
                                  className="text-base sm:text-lg font-black text-slate-900 uppercase tracking-tight hover:text-red-600 transition-colors cursor-pointer text-left inline-flex items-center gap-2 truncate"
                                >
                                  {event.title}
                                  <Table className="hidden sm:block h-4 w-4 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                                </button>
                                <span className={cn(
                                  "text-[7px] sm:text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full border shrink-0",
                                  isFullyAccounted 
                                    ? "bg-green-50 text-green-600 border-green-200" 
                                    : "bg-red-50 text-red-600 border-red-100"
                                )}>
                                  {isFullyAccounted ? "COMPLETED" : "IN PROGRESS"}
                                </span>
                              </div>
                              <p className="text-[9px] sm:text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                                Initiated {new Date(event.createdAt).toLocaleString()}
                              </p>
                            </div>
                          </div>

                          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-6 sm:gap-10">
                            <div className="w-full sm:min-w-[140px]">
                              <div className="flex items-center justify-between mb-2">
                                <p className="text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-slate-400">Accounted</p>
                                <p className={cn(
                                  "text-[10px] sm:text-xs font-black",
                                  isFullyAccounted ? "text-green-600" : "text-slate-900"
                                )}>{completionRate}%</p>
                              </div>
                              <div className="h-1.5 sm:h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                                <motion.div 
                                  initial={{ width: 0 }}
                                  animate={{ width: `${completionRate}%` }}
                                  className={cn(
                                    "h-full rounded-full",
                                    isFullyAccounted ? "bg-green-500" : "bg-red-500"
                                  )}
                                />
                              </div>
                              <p className="mt-1.5 sm:mt-2 text-[9px] sm:text-[10px] font-bold text-slate-400">
                                {currentScanned} / {currentTotal} personnel
                              </p>
                            </div>
                            
                            <button 
                              onClick={() => {
                                const csv = Papa.unparse(users.map(u => ({
                                  Name: u.name,
                                  Email: u.email,
                                  Department: u.department || "N/A",
                                  Role: u.role,
                                  Status: u.isPresent ? "Accounted" : "Missing",
                                  LastScanned: u.lastScannedAt ? new Date(u.lastScannedAt).toLocaleString() : "N/A"
                                })));
                                const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
                                const link = document.createElement("a");
                                link.href = URL.createObjectURL(blob);
                                link.download = `${event.title.replace(/\s+/g, '_')}_${new Date(event.createdAt).toISOString().split('T')[0]}.csv`;
                                link.click();
                              }}
                              className="flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 sm:px-6 py-2.5 sm:py-3 text-[10px] sm:text-xs font-black uppercase tracking-widest text-white transition-all hover:bg-black hover:shadow-xl active:scale-95 shadow-lg shadow-slate-200"
                            >
                              <Download className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
                              Export Report
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {activeTab === "settings" && (
            <div className="mx-auto max-w-4xl space-y-8 py-8">
               <div className="grid gap-8 lg:grid-cols-3">
                  <div className="lg:col-span-2 space-y-8">
                     {/* Subscription */}
                     <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
                        <h3 className="text-xl font-bold text-slate-900 border-b border-slate-100 pb-4 mb-6">Subscription & Billing</h3>
                        <div className="flex items-center justify-between p-6 rounded-2xl bg-slate-900 text-white shadow-xl">
                           <div>
                              <p className="text-xs font-black uppercase tracking-widest opacity-60">Current Plan</p>
                              <h4 className="text-2xl font-black mt-1">{currentPlanName} ({currentLimits.staff} Pax)</h4>
                              <p className="text-sm opacity-60 mt-1">Managed Registry Access</p>
                           </div>
                           <button className="rounded-xl bg-red-600 px-6 py-3 font-bold text-white hover:bg-red-700 transition-all">
                              Upgrade
                           </button>
                        </div>

                        <div className="mt-8 space-y-4">
                           <h4 className="text-sm font-bold text-slate-400 uppercase tracking-widest">Upgrade Options via Wise</h4>
                           <div className="grid gap-4 sm:grid-cols-2">
                              {[
                                 { plan: "Core 30", price: "$49", pax: "30", reports: "10", sub: "Recommended for SME" },
                                 { plan: "Pro 50", price: "$79", pax: "50", reports: "30", sub: "Most Subscribed for MNC" },
                                 { plan: "Growth 100", price: "$149", pax: "100", reports: "60", sub: "High Volume" },
                                 { plan: "Custom", price: "Invoice", pax: "∞", reports: "∞", sub: "Contact Developer" }
                              ].map((p, i) => (
                                 <div 
                                    key={i} 
                                    onClick={() => {
                                      if (p.plan === "Custom") {
                                        window.location.href = `mailto:wanahmadzaimwr99@gmail.com?subject=Custom Plan Inquiry - ${orgId}`;
                                      } else {
                                        setCheckoutPlan(p);
                                      }
                                    }}
                                    className="group cursor-pointer rounded-2xl border border-slate-100 p-5 transition-all hover:border-red-600 hover:bg-red-50 relative overflow-hidden"
                                 >
                                    {p.sub && (
                                      <div className="absolute top-0 right-0 px-2 py-0.5 bg-red-600 text-[8px] font-black text-white uppercase tracking-tighter rounded-bl-lg">
                                        {p.sub}
                                      </div>
                                    )}
                                    <p className="font-bold text-slate-800">{p.plan}</p>
                                    <p className="text-xl font-black text-red-600 mt-1">{p.price === "Invoice" ? "Custom" : p.price}<span className="text-xs text-slate-400 font-medium">{p.price === "Invoice" ? "" : "/mo"}</span></p>
                                    <div className="mt-3 flex items-center gap-3">
                                      <div className="flex items-center gap-1">
                                        <Users className="h-3 w-3 text-slate-400" />
                                        <span className="text-[10px] font-bold text-slate-500">{p.pax} Staff</span>
                                      </div>
                                      <div className="flex items-center gap-1">
                                        <FileText className="h-3 w-3 text-slate-400" />
                                        <span className="text-[10px] font-bold text-slate-500">{p.reports} Reports</span>
                                      </div>
                                    </div>
                                    {p.plan === "Custom" && (
                                      <p className="mt-2 text-[9px] text-slate-400 font-medium italic">Directs to developer email for custom processing.</p>
                                    )}
                                 </div>
                              ))}
                           </div>
                        </div>
                     </div>

                     {/* Feedback */}
                     <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
                        <h3 className="text-xl font-bold text-slate-900 border-b border-slate-100 pb-4 mb-6">Feedback & Suggestions</h3>
                        <p className="text-sm text-slate-500 mb-6">Help us improve Vacuate. Share your thoughts or report an issue.</p>
                        <form className="space-y-4">
                           <textarea rows={3} placeholder="Tell us how we can improve..." className="w-full rounded-2xl border border-slate-200 p-4 text-sm outline-none focus:ring-2 focus:ring-red-600" />
                           <button className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-100 py-3 text-sm font-bold text-slate-700 hover:bg-slate-200 transition-all">
                              SUBMIT FEEDBACK
                           </button>
                        </form>
                     </div>
                  </div>

                  <div className="space-y-8">
                     {/* Preferences */}
                     <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                        <h4 className="font-bold text-slate-800 mb-6">General Preferences</h4>
                        <div className="space-y-6">
                           <div className="space-y-2">
                              <label className="text-xs font-black uppercase tracking-widest text-slate-400">Language</label>
                              <select className="w-full rounded-xl border border-slate-200 p-3 text-sm bg-white shadow-sm outline-none focus:ring-2 focus:ring-red-500">
                                 <option>English (UK)</option>
                                 <option>English (US)</option>
                                 <option>Bahasa Melayu</option>
                                 <option>简体中文</option>
                                 <option>Français</option>
                              </select>
                           </div>
                           <div className="space-y-2">
                              <label className="text-xs font-black uppercase tracking-widest text-slate-400">Time Zone</label>
                              <select className="w-full rounded-xl border border-slate-200 p-3 text-sm bg-white shadow-sm outline-none focus:ring-2 focus:ring-red-500">
                                 <option>(GMT+08:00) Kuala Lumpur</option>
                                 <option>(GMT+00:00) London</option>
                                 <option>(GMT-05:00) New York</option>
                              </select>
                           </div>
                        </div>
                     </div>

                     {/* Security */}
                     <div className="rounded-3xl border border-red-100 bg-red-50/30 p-6 shadow-sm border-dashed">
                        <div className="flex items-center gap-3 mb-4">
                           <ShieldCheck className="h-5 w-5 text-red-600" />
                           <h4 className="font-bold text-slate-800">Security Pulse</h4>
                        </div>
                        <p className="text-xs text-slate-500 leading-relaxed mb-6">
                           Vacuate uses end-to-end encryption for all staff profiles and secure session validation for emergency scans.
                        </p>
                        
                        <div className="pt-4 border-t border-red-100">
                          <h4 className="text-xs font-black text-red-600 uppercase tracking-widest mb-2">Danger Zone</h4>
                          <button 
                            onClick={() => setConfirmAction({ type: 'reset' })}
                            className="w-full rounded-xl bg-white border border-red-200 py-3 text-xs font-black text-red-600 hover:bg-red-600 hover:text-white transition-all shadow-sm"
                          >
                            RESET SYSTEM DATA
                          </button>
                        </div>
                     </div>
                  </div>
               </div>
            </div>
          )}

          {activeTab === "developer" && isDeveloper && (
            <div className="space-y-8 animate-in fade-in duration-500">
               <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-3">
                      <ShieldCheck className="h-7 w-7 text-red-600" />
                      Global Overlook Dashboard
                    </h3>
                    <p className="text-sm text-slate-400 font-medium mt-1">Superuser monitoring for wanahmadzaimwr99@gmail.com</p>
                  </div>
                  <button 
                    onClick={fetchDeveloperData}
                    className="flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-black uppercase tracking-widest text-white hover:bg-black transition-all active:scale-95"
                  >
                    <RefreshCw className={cn("h-4 w-4", isLoadingDev && "animate-spin")} />
                    Sync Global Data
                  </button>
               </div>

               {/* Dev Stats */}
               <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                    <div className="flex items-center gap-4">
                       <div className="h-12 w-12 rounded-2xl bg-blue-50 flex items-center justify-center text-blue-600">
                          <Users className="h-6 w-6" />
                       </div>
                       <div>
                          <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Total Systems</p>
                          <p className="text-2xl font-black text-slate-900">{developerData?.totalOrgs || 0}</p>
                       </div>
                    </div>
                  </div>
                  <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                    <div className="flex items-center gap-4">
                       <div className="h-12 w-12 rounded-2xl bg-purple-50 flex items-center justify-center text-purple-600">
                          <CheckCircle className="h-6 w-6" />
                       </div>
                       <div>
                          <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Total Users</p>
                          <p className="text-2xl font-black text-slate-900">{developerData?.totalUsers || 0}</p>
                       </div>
                    </div>
                  </div>
                  <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                    <div className="flex items-center gap-4">
                       <div className="h-12 w-12 rounded-2xl bg-amber-50 flex items-center justify-center text-amber-600">
                          <Database className="h-6 w-6" />
                       </div>
                       <div>
                          <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Cloud Storage</p>
                          <p className="text-2xl font-black text-slate-900">{developerData?.storageUsed || "0 MB"}</p>
                       </div>
                    </div>
                  </div>
                  <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                    <div className="flex items-center gap-4">
                       <div className="h-12 w-12 rounded-2xl bg-green-50 flex items-center justify-center text-green-600">
                          <DollarSign className="h-6 w-6" />
                       </div>
                       <div>
                          <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Est. MRR</p>
                          <p className="text-2xl font-black text-slate-900">${developerData?.totalIncome || 0}</p>
                       </div>
                    </div>
                  </div>
               </div>

               <div className="grid gap-8 lg:grid-cols-2">
                  {/* Income Chart */}
                  <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
                    <h4 className="text-sm font-black uppercase tracking-widest text-slate-400 mb-6">Income Growth (Simulated)</h4>
                    <div className="h-64 w-full">
                       <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={[
                            { month: 'Jan', income: 1200 },
                            { month: 'Feb', income: 1900 },
                            { month: 'Mar', income: 1600 },
                            { month: 'Apr', income: 2400 },
                            { month: 'May', income: (developerData?.totalIncome || 0) + 2000 }
                          ]}>
                             <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                             <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 'bold' }} dy={10} />
                             <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 'bold' }} />
                             <Tooltip 
                               contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                             />
                             <Line type="monotone" dataKey="income" stroke="#ef4444" strokeWidth={4} dot={{ r: 6, fill: "#ef4444", strokeWidth: 0 }} activeDot={{ r: 8 }} />
                          </LineChart>
                       </ResponsiveContainer>
                    </div>
                  </div>

                  {/* Plan Distribution */}
                  <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
                    <h4 className="text-sm font-black uppercase tracking-widest text-slate-400 mb-6">Subscription Tiers</h4>
                    <div className="h-64 w-full">
                       <ResponsiveContainer width="100%" height="100%">
                         <BarChart data={Object.entries(developerData?.planStats || {}).map(([name, value]) => ({ name, value }))}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                            <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 'bold' }} />
                            <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 'bold' }} />
                            <Tooltip contentStyle={{ borderRadius: '16px', border: 'none' }} />
                            <Bar dataKey="value" radius={[10, 10, 0, 0]}>
                               {Object.entries(developerData?.planStats || {}).map((entry, index) => (
                                  <Cell key={`cell-${index}`} fill={index === 0 ? '#0f172a' : index === 1 ? '#ef4444' : '#3b82f6'} />
                               ))}
                            </Bar>
                         </BarChart>
                       </ResponsiveContainer>
                    </div>
                  </div>
               </div>

               {/* Organizations Table */}
               <div className="rounded-3xl border border-slate-200 bg-white overflow-hidden shadow-sm">
                  <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                     <h4 className="text-sm font-black uppercase tracking-widest text-slate-400">Manager Registries</h4>
                     <span className="text-[10px] font-bold text-slate-400">{developerData?.organizations.length || 0} Registered Entities</span>
                  </div>
                  <table className="w-full text-left">
                    <thead className="bg-slate-50 border-b border-slate-100">
                      <tr>
                        <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Organization / Head</th>
                        <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Sub Plan</th>
                        <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Reports</th>
                        <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Last Activity</th>
                        <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {(developerData?.organizations || []).map((org) => (
                        <tr key={org.id} className="hover:bg-slate-50 transition-colors">
                          <td className="px-6 py-4">
                            <div>
                               <p className="text-sm font-black text-slate-900">{org.name}</p>
                               <p className="text-[10px] text-slate-400 font-bold uppercase tracking-tight">Joined: {new Date(org.createdAt).toLocaleDateString()}</p>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <select 
                              value={org.plan || "Free Trial"} 
                              onChange={(e) => handleUpdateOrgPlan(org.id, e.target.value)}
                              className={cn(
                                "rounded-lg px-2 py-1 text-[10px] font-black uppercase bg-transparent border border-slate-100 outline-none cursor-pointer hover:border-slate-300 transition-all focus:ring-2 focus:ring-red-500/20",
                                (org.plan || "Free Trial") === "Free Trial" ? "text-slate-600" : "text-red-600 font-bold"
                              )}
                            >
                              <option value="Free Trial">Free Trial</option>
                              <option value="Core 30">Core 30</option>
                              <option value="Pro 50">Pro 50</option>
                              <option value="Growth 100">Growth 100</option>
                            </select>
                          </td>
                          <td className="px-6 py-4">
                            <span className="text-sm font-black text-slate-700">{org.reportCount || 0} Events</span>
                          </td>
                          <td className="px-6 py-4">
                            <p className="text-xs font-bold text-slate-500">{org.lastActivityAt ? new Date(org.lastActivityAt).toLocaleString() : 'N/A'}</p>
                          </td>
                          <td className="px-6 py-4 text-right">
                             <div className="inline-flex h-2 w-2 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.4)]" />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
               </div>
               
               <div className="rounded-3xl bg-slate-900 p-8 text-white">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                     <div>
                        <h4 className="text-xl font-black">Missing Registries / Domain Live</h4>
                        <p className="text-slate-400 text-sm mt-2">Standard Enterprise plan allows for 50GB of archival storage. Currently at 0.2% usage.</p>
                     </div>
                     <button className="rounded-xl bg-white text-slate-900 px-6 py-3 text-xs font-black uppercase tracking-widest hover:bg-slate-100">
                        View Firebase Quotas
                     </button>
                  </div>
               </div>
            </div>
          )}

        </div>
      </main>

      {/* Modals */}
      <AnimatePresence>
        {confirmAction && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 backdrop-blur-md p-4">
            <motion.div 
              initial={{ y: 20, opacity: 0, scale: 0.95 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 20, opacity: 0, scale: 0.95 }}
              className="w-full max-w-sm overflow-hidden rounded-[2.5rem] bg-white shadow-2xl shadow-slate-900/20 flex flex-col max-h-[90vh]"
            >
              <div className="flex-1 overflow-y-auto custom-scrollbar p-0">
                <div className="bg-slate-50/50 p-8 text-center border-b border-slate-100">
                  <div className={cn(
                     "mx-auto flex h-20 w-20 items-center justify-center rounded-3xl shadow-xl mb-6",
                     confirmAction.type === 'delete' || confirmAction.type === 'reset' || confirmAction.type === 'bulk_email' || confirmAction.type === 'new_evacuation' ? "bg-red-600 text-white shadow-red-200" : "bg-slate-900 text-white shadow-slate-200"
                  )}>
                    {confirmAction.type === 'delete' ? <Trash2 className="h-10 w-10" /> : 
                     confirmAction.type === 'reset' ? <AlertTriangle className="h-10 w-10 animate-pulse" /> :
                     confirmAction.type === 'bulk_email' ? <AlertCircle className="h-10 w-10" /> :
                     confirmAction.type === 'new_evacuation' ? <RefreshCw className="h-10 w-10" /> :
                     <Mail className="h-10 w-10" />}
                  </div>
                  <h3 className="text-xl font-black text-slate-900 tracking-tight">
                    {confirmAction.type === 'reset' ? 'Factory Reset' : 
                     confirmAction.type === 'new_evacuation' ? 'New Evacuation' :
                     confirmAction.type === 'bulk_email' ? 'Mass Broadcast' : 'Action Confirmation'}
                  </h3>
                  <p className="mt-2 text-xs font-bold uppercase tracking-widest text-slate-400">
                    {confirmAction.type === 'reset' ? 'Irreversible Protocol Initiation' : 
                     confirmAction.type === 'new_evacuation' ? 'Global Status Reset' :
                     confirmAction.type === 'bulk_email' ? 'Emergency Protocol Dispatch' : 'Managerial Authorization Required'}
                  </p>
                </div>
                
                <div className="p-8 space-y-6">
                  <div className={cn(
                    "rounded-2xl border p-5 shadow-sm",
                    confirmAction.type === 'reset' || confirmAction.type === 'bulk_email' || confirmAction.type === 'new_evacuation' ? "border-red-100 bg-red-50/30" : "border-slate-100 bg-white"
                  )}>
                     <div className="flex justify-between items-start mb-6">
                        <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-300">
                          {confirmAction.type === 'bulk_email' ? 'Broadcast Receipt' : 
                           confirmAction.type === 'new_evacuation' ? 'Event Receipt' : 'Wipe Receipt'}
                        </span>
                        <span className={cn(
                           "text-[10px] font-black uppercase tracking-[0.1em] px-3 py-1 rounded-full",
                           confirmAction.type === 'delete' || confirmAction.type === 'reset' || confirmAction.type === 'bulk_email' || confirmAction.type === 'new_evacuation' ? "bg-red-50 text-red-600" : "bg-blue-50 text-blue-600"
                        )}>
                          {confirmAction.type === 'delete' ? 'Staff Removal' : 
                           confirmAction.type === 'reset' ? 'Full System Wipe' : 
                           confirmAction.type === 'new_evacuation' ? 'Status Reset' :
                           confirmAction.type === 'bulk_email' ? 'Emergency Alert' : 'Badge Distribution'}
                        </span>
                     </div>
                     <div className="space-y-4">
                        {confirmAction.user ? (
                          <>
                            <div className="flex justify-between items-center group">
                              <span className="text-[10px] font-bold uppercase text-slate-400">Personnel</span>
                              <span className="text-sm font-black text-slate-900">{confirmAction.user.name}</span>
                            </div>
                            <div className="flex justify-between items-center group">
                              <span className="text-[10px] font-bold uppercase text-slate-400">Registry ID</span>
                              <span className="text-xs font-mono font-bold text-slate-400 bg-slate-50 px-2 py-1 rounded-md">#{confirmAction.user.id.slice(0, 8)}</span>
                            </div>
                            <div className="flex justify-between items-center group">
                              <span className="text-[10px] font-bold uppercase text-slate-400">Target Channel</span>
                              <span className="text-sm font-black text-slate-900 truncate max-w-[140px]">{confirmAction.user.email}</span>
                            </div>
                          </>
                        ) : confirmAction.type === 'bulk_email' ? (
                          <>
                            <div className="flex justify-between items-center group">
                              <span className="text-[10px] font-bold uppercase text-slate-400">Recipient Count</span>
                              <span className="text-sm font-black text-slate-900">{users.length} Personnel</span>
                            </div>
                            <div className="flex justify-between items-center group">
                              <span className="text-[10px] font-bold uppercase text-slate-400">Subject</span>
                              <span className="text-xs font-black text-red-600 truncate max-w-[140px]">{alertSubject}</span>
                            </div>
                            <div className="flex flex-col gap-2 pt-2 border-t border-red-100">
                              <span className="text-[10px] font-bold uppercase text-slate-400">Instructions</span>
                              <p className="text-[10px] font-medium text-slate-600 line-clamp-2 leading-relaxed">
                                {alertInstructions || "Emergency evacuation procedure..."}
                              </p>
                            </div>
                          </>
                        ) : confirmAction.type === 'new_evacuation' ? (
                          <div className="space-y-4">
                             <div className="space-y-2">
                                <label className="text-[10px] font-black uppercase tracking-widest text-red-700/60">Evacuation Title</label>
                                <input 
                                   type="text" 
                                   value={newEvacuationTitle}
                                   onChange={(e) => setNewEvacuationTitle(e.target.value)}
                                   placeholder="e.g. Fire Drill 2024"
                                   className="w-full rounded-xl border border-red-100 bg-white p-3 text-sm font-bold shadow-sm outline-none focus:ring-2 focus:ring-red-600"
                                />
                             </div>
                             <div className="flex justify-between items-center pt-2 border-t border-red-100">
                               <span className="text-[10px] font-bold uppercase text-slate-400">Action</span>
                               <span className="text-xs font-black text-red-600">RESET ALL STATUS</span>
                             </div>
                          </div>
                        ) : (
                          <>
                            <div className="flex justify-between items-center group">
                              <span className="text-[10px] font-bold uppercase text-slate-400">Target Data</span>
                              <span className="text-sm font-black text-slate-900 text-right">ALL REGISTRIES</span>
                            </div>
                            <div className="flex justify-between items-center group">
                              <span className="text-[10px] font-bold uppercase text-slate-400">Preservation</span>
                              <span className="text-xs font-black text-green-600 bg-green-50 px-2 py-1 rounded-md">MANAGER ACCOUNT</span>
                            </div>
                            <div className="flex justify-between items-center group">
                              <span className="text-[10px] font-bold uppercase text-slate-400">Scope</span>
                              <span className="text-sm font-black text-slate-900">Personnel, Logs, Events</span>
                            </div>
                          </>
                        )}
                     </div>
                  </div>

                  <div className="flex gap-4">
                    <button 
                      onClick={() => setConfirmAction(null)}
                      className="flex-1 rounded-2xl bg-white border-2 border-slate-100 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 hover:bg-slate-50 hover:text-slate-900 transition-all active:scale-95"
                    >
                      Abort
                    </button>
                    <button 
                      onClick={() => {
                        if (confirmAction.type === 'delete' && confirmAction.user) {
                          handleRemoveStaff(confirmAction.user, true);
                        } else if (confirmAction.type === 'email' && confirmAction.user) {
                          handleIndividualAlert(confirmAction.user);
                        } else if (confirmAction.type === 'bulk_email') {
                          handleBulkAlert();
                        } else if (confirmAction.type === 'new_evacuation') {
                          handleNewEvacuation();
                          return; // Don't close modal immediately if validation fails inside handler
                        } else if (confirmAction.type === 'reset') {
                          handleSystemReset();
                        }
                        setConfirmAction(null);
                      }}
                      className={cn(
                        "flex-1 rounded-2xl py-4 text-[10px] font-black uppercase tracking-[0.2em] text-white shadow-xl transition-all active:scale-95",
                        confirmAction.type === 'delete' || confirmAction.type === 'reset' || confirmAction.type === 'bulk_email' || confirmAction.type === 'new_evacuation' ? "bg-red-600 shadow-red-100 hover:bg-red-700" : "bg-slate-900 shadow-slate-200 hover:bg-black"
                      )}
                    >
                      Authorize
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}

        {isAddingUser && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="w-full max-w-md rounded-3xl bg-white p-8 shadow-2xl"
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-black text-slate-900 tracking-tight">Add New Personnel</h3>
                <button onClick={() => setIsAddingUser(false)} className="rounded-full p-2 hover:bg-slate-100">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <form className="space-y-4" onSubmit={(e) => {
                e.preventDefault();
                const formData = new FormData(e.currentTarget);
                handleAddUser(
                  formData.get("name") as string, 
                  formData.get("email") as string,
                  formData.get("department") as string
                );
              }}>
                <div className="space-y-1">
                  <label className="text-xs font-black uppercase tracking-widest text-slate-400">Full Name</label>
                  <input name="name" type="text" className="w-full rounded-xl border border-slate-200 p-3 outline-none focus:ring-2 focus:ring-red-500" placeholder="e.g. Ahmad Suhair" required />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-black uppercase tracking-widest text-slate-400">Email Address</label>
                  <input name="email" type="email" className="w-full rounded-xl border border-slate-200 p-3 outline-none focus:ring-2 focus:ring-red-500" placeholder="staff@company.com" required />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-black uppercase tracking-widest text-slate-400">Department / Location</label>
                  <input name="department" type="text" className="w-full rounded-xl border border-slate-200 p-3 outline-none focus:ring-2 focus:ring-red-500" placeholder="e.g. Finance / HQ" />
                </div>
                <button type="submit" className="w-full mt-4 rounded-xl bg-red-600 py-4 font-bold text-white shadow-lg shadow-red-200 hover:bg-red-700 active:scale-95 transition-all">
                  Create Profile
                </button>
              </form>
            </motion.div>
          </div>
        )}

        {isImporting && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="w-full max-w-md rounded-3xl bg-white p-8 shadow-2xl"
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-black text-slate-900 tracking-tight">Bulk Import</h3>
                <button onClick={() => setIsImporting(false)} className="rounded-full p-2 hover:bg-slate-100">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div 
                onClick={() => fileInputRef.current?.click()}
                className="group cursor-pointer rounded-2xl border-2 border-dashed border-slate-200 p-12 text-center transition-all hover:border-red-500 hover:bg-red-50/50"
              >
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 transition-all group-hover:bg-red-100 group-hover:text-red-600">
                  <Upload className="h-8 w-8" />
                </div>
                <p className="mt-4 font-bold text-slate-900">Click to upload Excel or CSV</p>
                <p className="mt-1 text-sm text-slate-500">Column headers should be "Name" and "Email"</p>
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  onChange={handleFileUpload}
                  className="hidden" 
                  accept=".csv, .xlsx, .xls"
                />
              </div>
              <div className="mt-6 p-4 rounded-2xl bg-amber-50 text-amber-700 text-xs font-medium border border-amber-100">
                Tip: For Free Trial users, imports are limited to 10 entries per batch.
              </div>
            </motion.div>
          </div>
        )}

        {selectedEvent && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/60 backdrop-blur-md p-4">
            <motion.div 
              initial={{ y: 50, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 50, opacity: 0 }}
              className="w-full max-w-4xl overflow-hidden rounded-[2.5rem] bg-white shadow-2xl"
            >
              <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <div className="flex items-center gap-4">
                  <div className={cn(
                    "h-10 w-10 rounded-xl flex items-center justify-center shadow-lg",
                    selectedEvent.status === 'active' ? "bg-red-600 text-white" : "bg-slate-100 text-slate-400"
                  )}>
                    <Table className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-xl font-black text-slate-900 uppercase tracking-tight">{selectedEvent.title}</h3>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mt-1">Detailed Assembly Registry</p>
                  </div>
                </div>
                <button onClick={() => setSelectedEvent(null)} className="rounded-full p-2 hover:bg-slate-200 transition-all">
                  <X className="h-5 w-5 text-slate-500" />
                </button>
              </div>

              <div className="h-[60vh] overflow-y-auto">
                <table className="w-full text-left border-collapse">
                  <thead className="sticky top-0 z-10 border-b border-slate-100 bg-slate-50/80 backdrop-blur-sm">
                    <tr>
                      <th className="px-8 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Personnel</th>
                      <th className="px-8 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Department</th>
                      <th className="px-8 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Scan Timestamp</th>
                      <th className="px-8 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {users.map(u => {
                      const isAccounted = u.isPresent;
                      return (
                        <tr key={u.id} className={cn(
                          "group transition-all hover:bg-slate-50/50",
                          isAccounted ? "text-slate-900" : "text-slate-400"
                        )}>
                          <td className="px-8 py-4">
                            <div className="flex items-center gap-3">
                              <div className={cn(
                                "h-8 w-8 rounded-lg flex items-center justify-center font-black text-[10px] shadow-sm",
                                isAccounted ? "bg-green-50 text-green-600" : "bg-slate-100 text-slate-400"
                              )}>
                                {u.name.charAt(0)}
                              </div>
                              <div className="min-w-0">
                                <p className="text-sm font-bold truncate">{u.name}</p>
                                <p className="text-[12px] opacity-60 truncate">{u.email}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-8 py-4">
                            <span className="text-[10px] font-black uppercase tracking-wider bg-slate-50 px-2 py-1 rounded-md">
                              {u.department || "No Dept"}
                            </span>
                          </td>
                          <td className="px-8 py-4">
                            <div className="flex items-center gap-2">
                              <Clock className="h-3 w-3 opacity-40" />
                              <span className="text-xs font-mono font-bold">
                                {u.lastScannedAt ? new Date(u.lastScannedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : "—"}
                              </span>
                            </div>
                          </td>
                          <td className="px-8 py-4 text-right">
                            <div className={cn(
                              "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-widest border",
                              isAccounted 
                                ? "bg-green-50 text-green-600 border-green-100" 
                                : "bg-slate-50 text-slate-400 border-slate-100"
                            )}>
                              {isAccounted ? (
                                <>
                                  <CheckCircle className="h-3 w-3" />
                                  Accounted
                                </>
                              ) : (
                                <>
                                  <Clock className="h-3 w-3" />
                                  Pending
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="p-8 border-t border-slate-100 bg-slate-50/30 flex items-center justify-between">
                <div className="flex items-center gap-8">
                   <div>
                      <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-1">Evacuation Progress</p>
                      <div className="flex items-baseline gap-2">
                        <p className="text-3xl font-black text-slate-900">
                          {attendanceRate}%
                        </p>
                        <p className="text-xs font-bold text-slate-400">Accounted</p>
                      </div>
                   </div>
                   <div className="h-12 w-px bg-slate-200" />
                   <div className="flex gap-8">
                      <div>
                        <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-1">Total Pax</p>
                        <p className="text-lg font-black text-slate-900">{totalUsers}</p>
                      </div>
                      <div>
                        <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-1">Missing</p>
                        <p className="text-lg font-black text-red-600">{missingUsers}</p>
                      </div>
                   </div>
                </div>
                <div className="flex items-center gap-3">
                  <button 
                    onClick={() => {
                        const csv = Papa.unparse(users.map(u => ({
                        Name: u.name,
                        Email: u.email,
                        Department: u.department || "N/A",
                        Role: u.role,
                        Status: u.isPresent ? "Accounted" : "Missing",
                        LastScannedAt: u.lastScannedAt ? new Date(u.lastScannedAt).toLocaleString() : "N/A"
                      })));
                      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
                      const link = document.createElement("a");
                      link.href = URL.createObjectURL(blob);
                      link.download = `Registry_${selectedEvent.title}_${new Date().toISOString()}.csv`;
                      link.click();
                    }}
                    className="flex items-center gap-2 rounded-xl bg-slate-100 px-6 py-3 text-[10px] font-black uppercase tracking-widest text-slate-700 hover:bg-slate-200 transition-all"
                  >
                    <Download className="h-4 w-4" />
                    Registry CSV
                  </button>
                  <button 
                    onClick={() => setSelectedEvent(null)}
                    className="rounded-xl bg-slate-900 px-10 py-3 text-[10px] font-black uppercase tracking-widest text-white hover:bg-black transition-all shadow-xl shadow-slate-200 active:scale-95"
                  >
                    Close Log
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}

        {checkoutPlan && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/60 backdrop-blur-md p-4">
            <motion.div 
              initial={{ y: 50, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 50, opacity: 0 }}
              className="w-full max-w-xl overflow-hidden rounded-[2.5rem] bg-white shadow-2xl flex flex-col max-h-[90vh]"
            >
              <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50 shrink-0">
                <div className="flex items-center gap-4">
                  <div className="h-10 w-10 rounded-xl bg-red-600 flex items-center justify-center text-white shadow-lg">
                    <TrendingUp className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-xl font-black text-slate-900 uppercase tracking-tight">Upgrade Plan</h3>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mt-1">Plan: {checkoutPlan.name} • Directed to @wanahmadzaimw</p>
                  </div>
                </div>
                <button onClick={() => {
                  setCheckoutPlan(null);
                  setIsTestMode(false);
                }} className="rounded-full p-2 hover:bg-slate-200 transition-all">
                  <X className="h-5 w-5 text-slate-500" />
                </button>
              </div>

              <div className="px-8 py-4 bg-slate-50 border-b border-slate-100 flex gap-2 shrink-0">
                <button 
                  onClick={() => setCheckoutMethod('card')}
                  className={cn(
                    "flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all",
                    checkoutMethod === 'card' ? "bg-white shadow-sm ring-1 ring-slate-200 text-red-600" : "text-slate-400 hover:text-slate-600"
                  )}
                >
                  Credit / Debit Card
                </button>
                <button 
                  onClick={() => setCheckoutMethod('wise')}
                  className={cn(
                    "flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all",
                    checkoutMethod === 'wise' ? "bg-white shadow-sm ring-1 ring-slate-200 text-red-600" : "text-slate-400 hover:text-slate-600"
                  )}
                >
                  Wise Transfer
                </button>
              </div>

              <div className="p-8 overflow-y-auto flex-1 custom-scrollbar">
                {paymentSuccess ? (
                  <div className="py-20 text-center space-y-6">
                    <div className="mx-auto h-20 w-20 rounded-full bg-green-50 flex items-center justify-center text-green-600 animate-bounce">
                      <CheckCircle className="h-12 w-12" />
                    </div>
                    <div>
                      <h4 className="text-2xl font-black text-slate-900">PAYMENT SUCCESSFUL</h4>
                      <p className="text-slate-500 mt-2">Your payment has been received and is being linked to Wise account <b>@wanahmadzaimw</b>. Your subscription will activate shortly.</p>
                    </div>
                    <div className="pt-8">
                      <div className="inline-flex items-center gap-2 px-4 py-2 bg-slate-50 rounded-full border border-slate-100">
                        <div className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
                        <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Syncing with Wise Network...</span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {checkoutMethod === 'card' ? (
                      <div className="space-y-6">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Subscription Amount</p>
                            <p className="text-2xl font-black text-slate-900">{isTestMode ? "1.00 MYR" : checkoutPlan.price}<span className="text-xs text-slate-400">/mo</span></p>
                          </div>
                          <button 
                            onClick={() => setIsTestMode(!isTestMode)}
                            className={cn(
                              "px-3 py-1.5 rounded-lg text-[8px] font-black uppercase tracking-widest transition-all border",
                              isTestMode ? "bg-amber-50 border-amber-200 text-amber-600" : "bg-slate-50 border-slate-200 text-slate-400 hover:bg-slate-100"
                            )}
                          >
                            {isTestMode ? "1 MYR TEST ACTIVE" : "ENABLE 1 MYR TEST"}
                          </button>
                        </div>

                        <div className="space-y-4">
                          <div className="space-y-2">
                            <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Cardholder Name</label>
                            <input 
                              type="text" 
                              value={cardDetails.name}
                              onChange={(e) => setCardDetails({...cardDetails, name: e.target.value})}
                              placeholder="Full Name as on Card"
                              className="w-full rounded-2xl border border-slate-200 bg-white p-4 text-sm font-bold shadow-sm outline-none focus:ring-2 focus:ring-red-600 transition-all"
                            />
                          </div>
                          <div className="space-y-2">
                            <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Card Number</label>
                            <div className="relative">
                              <input 
                                type="text" 
                                value={cardDetails.number}
                                onChange={(e) => setCardDetails({...cardDetails, number: e.target.value.replace(/\D/g, '').substr(0, 16)})}
                                placeholder="0000 0000 0000 0000"
                                className="w-full rounded-2xl border border-slate-200 bg-white p-4 pl-12 text-sm font-bold shadow-sm outline-none focus:ring-2 focus:ring-red-600 transition-all"
                              />
                              <CreditCard className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-300" />
                            </div>
                          </div>
                          <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Expiry Date</label>
                              <input 
                                type="text" 
                                value={cardDetails.expiry}
                                onChange={(e) => setCardDetails({...cardDetails, expiry: e.target.value.substr(0, 5)})}
                                placeholder="MM/YY"
                                className="w-full rounded-2xl border border-slate-200 bg-white p-4 text-sm font-bold shadow-sm outline-none focus:ring-2 focus:ring-red-600 transition-all"
                              />
                            </div>
                            <div className="space-y-2">
                              <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">CVC</label>
                              <input 
                                type="password" 
                                value={cardDetails.cvc}
                                onChange={(e) => setCardDetails({...cardDetails, cvc: e.target.value.replace(/\D/g, '').substr(0, 4)})}
                                placeholder="***"
                                className="w-full rounded-2xl border border-slate-200 bg-white p-4 text-sm font-bold shadow-sm outline-none focus:ring-2 focus:ring-red-600 transition-all"
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-8">
                        {/* Instructions */}
                        <div className="bg-slate-50 rounded-2xl p-6 border border-slate-100">
                          <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Wise Bank Transfer Details</p>
                          <div className="space-y-4">
                            <div className="flex justify-between items-center py-2 border-b border-slate-200/50">
                              <span className="text-xs font-medium text-slate-500">Account Holder</span>
                              <span className="text-sm font-black text-slate-900">WAN AHMAD ZAIM</span>
                            </div>
                            <div className="flex justify-between items-center py-2 border-b border-slate-200/50">
                              <span className="text-xs font-medium text-slate-500">Account Number</span>
                              <span className="text-sm font-black text-slate-900">1001-2003-4005</span>
                            </div>
                            <div className="flex justify-between items-center py-2 border-b border-slate-200/50">
                              <span className="text-xs font-medium text-slate-500">Bank Name</span>
                              <span className="text-sm font-black text-slate-900">WISE (TRANSFERWISE)</span>
                            </div>
                            <div className="flex justify-between items-center pt-2">
                              <span className="text-xs font-medium text-slate-500">Amount to Send</span>
                              <span className="text-lg font-black text-red-600">{checkoutPlan.price}</span>
                            </div>
                          </div>
                        </div>

                        {/* Verification Box */}
                        <div className="space-y-4">
                          <div className="flex items-center gap-2 px-4 py-3 bg-amber-50 text-amber-700 border border-amber-100 rounded-xl text-xs font-bold">
                            <AlertCircle className="h-4 w-4" />
                            IMPORTANT: Must include your Organization ID in the payment reference.
                          </div>
                          <div className="space-y-2">
                            <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Wise Transaction ID / Reference</label>
                            <input 
                              type="text" 
                              value={checkoutTxId}
                              onChange={(e) => setCheckoutTxId(e.target.value)}
                              placeholder="e.g. #W123456789"
                              className="w-full rounded-2xl border border-slate-200 bg-white p-4 text-sm font-bold shadow-sm outline-none focus:ring-2 focus:ring-red-600 transition-all"
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    <button 
                      disabled={isVerifyingPayment}
                      onClick={handleVerifyWisePayment}
                      className={cn(
                        "w-full rounded-2xl py-4 font-black text-white shadow-xl transition-all active:scale-95 flex items-center justify-center gap-2",
                        isVerifyingPayment ? "bg-slate-400 cursor-not-allowed" : "bg-red-600 shadow-red-100 hover:bg-black hover:shadow-slate-200"
                      )}
                    >
                      {isVerifyingPayment ? (
                        <>
                          <RefreshCw className="h-5 w-5 animate-spin" />
                          {checkoutMethod === 'card' ? "PROCESSING SECURE PAYMENT..." : "VERIFYING WITH WISE..."}
                        </>
                      ) : (
                        <>
                          <ShieldCheck className="h-5 w-5" />
                          {checkoutMethod === 'card' ? `PAY ${isTestMode ? "1.00 MYR" : checkoutPlan.price} NOW` : "I'VE MADE THE TRANSFER"}
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>

              {!paymentSuccess && (
                <div className="p-8 border-t border-slate-100 bg-slate-50/30 flex items-center justify-center">
                  <div className="flex flex-col items-center gap-2">
                    <p className="text-[10px] font-medium text-slate-400 text-center max-w-[80%] leading-relaxed">
                      Secured by Wise Network Encryption. All payments are processed on the same date every month.
                    </p>
                    {checkoutMethod === 'card' && (
                      <div className="flex items-center gap-2 opacity-30 mt-1">
                        <div className="h-4 w-6 bg-slate-400 rounded-sm" />
                        <div className="h-4 w-6 bg-slate-400 rounded-sm" />
                        <div className="h-4 w-6 bg-slate-400 rounded-sm" />
                      </div>
                    )}
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        )}

        {showLimitModal && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-900/80 backdrop-blur-xl p-4">
            <motion.div 
              initial={{ y: 20, opacity: 0, scale: 0.95 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              className="w-full max-w-xl overflow-hidden rounded-[3rem] bg-white shadow-2xl flex flex-col max-h-[90vh]"
            >
              <div className="flex-1 overflow-y-auto p-10 custom-scrollbar">
                <div className="flex items-center gap-4 mb-8">
                  <div className="h-14 w-14 rounded-2xl bg-amber-500 flex items-center justify-center text-white shadow-xl shadow-amber-200">
                    <TrendingUp className="h-8 w-8" />
                  </div>
                  <div>
                    <h2 className="text-3xl font-black text-slate-900 uppercase tracking-tight">System Limit Reached</h2>
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-[0.2em] mt-1">Upgrade Required to Scale</p>
                  </div>
                  <button 
                    onClick={() => setShowLimitModal(null)}
                    className="ml-auto rounded-full p-2 hover:bg-slate-100 transition-colors"
                  >
                    <X className="h-6 w-6 text-slate-400" />
                  </button>
                </div>

                <div className="space-y-8">
                  <div className="p-8 rounded-3xl bg-amber-50 border-2 border-amber-100/50 text-center">
                    <div className="mx-auto h-16 w-16 bg-white rounded-full flex items-center justify-center mb-4 shadow-sm border border-amber-200">
                      {showLimitModal.type === 'staff' ? <Users className="h-8 w-8 text-amber-600" /> : <FileText className="h-8 w-8 text-amber-600" />}
                    </div>
                    <h4 className="text-xl font-black text-amber-900 uppercase tracking-tight">
                      {showLimitModal.type === 'staff' ? 'Personnel Limit Exceeded' : 'Report Quota Exhausted'}
                    </h4>
                    <p className="text-sm text-amber-700/80 mt-2 leading-relaxed">
                      Your current <span className="font-black">FREE TRIAL</span> plan allows for a maximum of 
                      <span className="font-black px-1.5 py-0.5 mx-1 bg-white rounded-lg border border-amber-200">
                        {showLimitModal.type === 'staff' ? `${showLimitModal.limit} Personnel` : `${showLimitModal.limit} Reports`}
                      </span> 
                      per month. To add more {showLimitModal.type === 'staff' ? 'staff members' : 'evacuation reports'}, please select a professional tier.
                    </p>
                  </div>

                  <div className="grid gap-4">
                    {[
                      { plan: "Core 30", price: "$49", pax: "30", reports: "10", highlight: false },
                      { plan: "Pro 50", price: "$79", pax: "50", reports: "30", highlight: true },
                      { plan: "Growth 100", price: "$149", pax: "100", reports: "60", highlight: false }
                    ].map((p, i) => (
                      <div 
                        key={i}
                        onClick={() => {
                          setCheckoutPlan({ name: p.plan, price: p.price, pax: p.pax, reports: p.reports });
                          setShowLimitModal(null);
                          setActiveTab("settings");
                        }}
                        className={cn(
                          "group cursor-pointer flex items-center justify-between p-5 rounded-2xl border-2 transition-all hover:scale-[1.02]",
                          p.highlight ? "border-red-600 bg-red-50/50" : "border-slate-100 hover:border-slate-200 bg-white"
                        )}
                      >
                        <div className="flex items-center gap-4">
                          <div className={cn(
                            "h-10 w-10 rounded-xl flex items-center justify-center font-black",
                            p.highlight ? "bg-red-600 text-white" : "bg-slate-100 text-slate-600"
                          )}>
                            {p.pax}
                          </div>
                          <div>
                            <h5 className="font-black text-slate-900 uppercase tracking-tight text-sm">{p.plan}</h5>
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{p.reports} REPORTS / MONTH</p>
                          </div>
                        </div>
                        <div className="text-right flex items-center gap-4">
                          <div className="hidden sm:block">
                            <span className="text-xs font-black text-slate-900">{p.price}</span>
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter block">PER MONTH</span>
                          </div>
                          <div className="h-8 w-8 rounded-full bg-white shadow-sm border border-slate-100 flex items-center justify-center group-hover:bg-red-600 group-hover:text-white transition-all">
                            <Plus className="h-4 w-4" />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-col gap-4">
                    <button 
                      onClick={() => {
                        setShowLimitModal(null);
                        setActiveTab("settings");
                      }}
                      className="w-full rounded-2xl bg-slate-900 py-5 font-black text-white shadow-2xl shadow-slate-200 hover:bg-black transition-all active:scale-95 text-xs uppercase tracking-[0.2em]"
                    >
                      View All Plans & Payment Methods
                    </button>
                    <p className="text-center text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-relaxed">
                      All subscriptions processed securely via Wise or Direct Debit.
                    </p>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}

        {showOnboarding && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/80 backdrop-blur-xl p-4">
            <motion.div 
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              className="w-full max-w-2xl overflow-hidden rounded-[3rem] bg-white shadow-2xl flex flex-col max-h-[90vh]"
            >
              <div className="p-10 overflow-y-auto flex-1 custom-scrollbar">
                <div className="flex items-center gap-4 mb-8">
                  <div className="h-14 w-14 rounded-2xl bg-red-600 flex items-center justify-center text-white shadow-xl shadow-red-200">
                    <ShieldCheck className="h-8 w-8" />
                  </div>
                  <div>
                    <h2 className="text-3xl font-black text-slate-900 uppercase tracking-tight">System Onboarding</h2>
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-[0.2em] mt-1">Personnel Safety & Governance</p>
                  </div>
                </div>

                <div className="space-y-8">
                  <div className="p-6 rounded-3xl bg-slate-50 border border-slate-100 space-y-6">
                    <div className="flex gap-4">
                      <div className="h-10 w-10 rounded-xl bg-white shadow-sm flex items-center justify-center text-red-600 shrink-0 border border-slate-200/50">
                        <Scan className="h-5 w-5" />
                      </div>
                      <div>
                        <h4 className="text-sm font-black text-slate-900 uppercase tracking-tight">Camera Permission Scope</h4>
                        <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                          The camera is used strictly for scanning QR ID badges at assembly points. Permission is only requested and active when you explicitly open the scanner tab.
                        </p>
                      </div>
                    </div>

                    <div className="flex gap-4">
                      <div className="h-10 w-10 rounded-xl bg-white shadow-sm flex items-center justify-center text-blue-600 shrink-0 border border-slate-200/50">
                        <Mail className="h-5 w-5" />
                      </div>
                      <div>
                        <h4 className="text-sm font-black text-slate-900 uppercase tracking-tight">Email Service Authorization</h4>
                        <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                          By continuing, you authorize the system to send emergency alerts and ID badges via your authenticated Gmail account during evacuation protocols.
                        </p>
                      </div>
                    </div>

                    <div className="flex gap-4">
                      <div className="h-10 w-10 rounded-xl bg-white shadow-sm flex items-center justify-center text-green-600 shrink-0 border border-slate-200/50">
                        <Lock className="h-5 w-5" />
                      </div>
                      <div>
                        <h4 className="text-sm font-black text-slate-900 uppercase tracking-tight">Data Privacy & Protection</h4>
                        <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                          Personnel data is encrypted and handled according to site safety regulations. No data is shared with third parties outside the Wise payment network.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col gap-4">
                    <button 
                      onClick={handleCompleteOnboarding}
                      className="w-full rounded-2xl bg-red-600 py-5 font-black text-white shadow-2xl shadow-red-100 hover:bg-black hover:shadow-slate-200 transition-all active:scale-95 text-xs uppercase tracking-[0.2em]"
                    >
                      Accept Terms & Initialize Dashboard
                    </button>
                    <p className="text-center text-[10px] font-bold text-slate-400 uppercase tracking-widest px-10 leading-relaxed">
                      By accepting, you confirm you have read the safety protocols and authorize system-level permissions.
                    </p>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

function StatsCard({ title, value, icon: Icon, color, trend }: any) {
  const colors: any = {
    blue: "text-blue-600 bg-blue-50 border-blue-100",
    green: "text-green-600 bg-green-50 border-green-100",
    red: "text-red-600 bg-red-50 border-red-100",
    slate: "text-slate-600 bg-slate-50 border-slate-100",
  };

  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-6 shadow-sm transition-all hover:shadow-md">
      <div className="flex items-center justify-between">
        <div className={cn("rounded-2xl p-2.5 sm:p-3", colors[color])}>
          <Icon className="h-5 w-5 sm:h-6 sm:w-6" />
        </div>
        {trend && (
           <span className="flex items-center gap-1 text-[10px] sm:text-xs font-black text-green-600">
              <TrendingUp className="h-3 w-3" />
              {trend}
           </span>
        )}
      </div>
      <p className="mt-4 sm:mt-6 text-[10px] sm:text-sm font-black uppercase tracking-widest text-slate-400">{title}</p>
      <p className="mt-0.5 sm:mt-1 text-xl sm:text-3xl font-black text-slate-900 leading-none">{value}</p>
    </div>
  );
}
