"use client";

import React from "react";
import { useSession } from "next-auth/react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Role } from "@/types";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { api } from "@/lib/api";
import {
  Briefcase,
  CheckCircle,
  Clock,
  AlertTriangle,
  Star,
  Users,
  FileText,
  Key,
  ThumbsUp,
  Loader2,
  Store,
  ArrowRight,
  User,
  MapPin,
  TrendingUp,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { format } from "date-fns";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useTranslations } from "next-intl";
import dynamic from "next/dynamic";
import FleetTrackingWidget from "./components/fleet-tracking-widget";

const EnrouteMap = dynamic(() => import("./components/enroute-map"), {
  ssr: false,
  loading: () => (
    <div className="h-[250px] w-full rounded-2xl bg-slate-100 animate-pulse border border-slate-200"></div>
  ),
});

export default function DashboardPage() {
  const { data: session } = useSession();
  const t = useTranslations("Dashboard");
  const tState = useTranslations("JobStates");
  const role = session?.user?.role as Role;

  const { data, isLoading, error } = useQuery({
    queryKey: ["dashboardStats"],
    queryFn: () => api.get<any>("/jobs/stats"),
    enabled: !!role,
  });

  if (!role || isLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-brand-500" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-[50vh] items-center justify-center text-red-500">
        {t("loadingError")}
      </div>
    );
  }

  const stats = data?.stats;

  // Role-based gradient themes
  const roleGradients = {
    admin: {
      bg: "from-purple-100/40 via-brand-50/20",
      blob1: "bg-purple-300/20",
      blob2: "bg-brand-300/20",
    },
    sub_admin: {
      bg: "from-purple-100/40 via-brand-50/20",
      blob1: "bg-purple-300/20",
      blob2: "bg-brand-300/20",
    },
    operations: {
      bg: "from-blue-100/40 via-cyan-50/20",
      blob1: "bg-blue-300/20",
      blob2: "bg-cyan-300/20",
    },
    outlet: {
      bg: "from-emerald-100/40 via-teal-50/20",
      blob1: "bg-emerald-300/20",
      blob2: "bg-teal-300/20",
    },
    internal_technician: {
      bg: "from-orange-100/40 via-amber-50/20",
      blob1: "bg-orange-300/20",
      blob2: "bg-amber-300/20",
    },
  } as const;

  const currentTheme =
    roleGradients[role as keyof typeof roleGradients] || roleGradients.admin;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      className="-m-4 md:-m-8 p-4 md:p-8 min-h-[calc(100vh-2rem)] bg-transparent text-slate-800 space-y-8 relative overflow-hidden"
    >
      <div className="relative z-10 mb-6 pt-2">
        <div className="absolute inset-0 bg-gradient-to-r from-brand-50 via-white to-transparent rounded-2xl -z-10 border border-brand-100/50 shadow-sm" />
        <div className="flex flex-col md:flex-row md:justify-between md:items-end gap-6 py-5 px-6">
          <div>
            <div className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-white border border-brand-200/60 shadow-sm text-brand-700 text-xs font-semibold uppercase tracking-wider mb-4">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-brand-500"></span>
              </span>
              {t("liveOverview")}
            </div>
            <h1 className="text-2xl md:text-3xl font-semibold text-slate-800 tracking-tight mb-1.5">
              {t("title")}
            </h1>
            <p className="text-slate-500 text-sm md:text-base font-normal max-w-2xl leading-relaxed">
              {t("welcome")}
            </p>
          </div>
        </div>
      </div>

      <div className="relative z-10">
        {["admin", "sub_admin"].includes(role) && (
          <AdminDashboard stats={stats} />
        )}
        {role === "operations" && <OperationsDashboard stats={stats} />}
        {role === "outlet" && <OutletDashboard stats={stats} />}
        {role === "internal_technician" && (
          <TechnicianDashboard stats={stats} />
        )}
      </div>
    </motion.div>
  );
}

function AdminDashboard({ stats }: { stats: any }) {
  const t = useTranslations("Dashboard");
  const tState = useTranslations("JobStates");
  if (!stats) return null;

  const stateData = Object.entries(stats.byState || {}).map(
    ([name, value]) => ({ name, value }),
  );
  const COLORS = [
    "#0ea5e9",
    "#8b5cf6",
    "#10b981",
    "#f59e0b",
    "#ef4444",
    "#ec4899",
  ];

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4 mb-8">
        <StatCard
          title={t("jobsToday")}
          value={stats.jobsToday || 0}
          subtitle={t("jobsThisWeekSubtitle", {
            count: stats.jobsThisWeek || 0,
          })}
          icon={<Briefcase className="text-brand-500" />}
        />
        <StatCard
          title={t("weeklyCompletion")}
          value={stats.completedThisWeek || 0}
          subtitle={t("jobsFinishedSubtitle")}
          icon={<CheckCircle className="text-emerald-500" />}
        />
        <StatCard
          title={t("techUtilization")}
          value={`${stats.techUtilization || 0}%`}
          subtitle={t("activeWorkforceSubtitle")}
          icon={<Clock className="text-blue-500" />}
        />
        <StatCard
          title={t("avgTechRating")}
          value={stats.avgRating || "0.0"}
          subtitle={t("allTimeFeedbackSubtitle")}
          icon={<Star className="text-yellow-500" />}
        />
        <StatCard
          title={t("avgTurnaround")}
          value={
            stats.avgTurnaroundHours ? `${stats.avgTurnaroundHours}h` : t("na")
          }
          subtitle={t("assignedToCompletedSubtitle")}
          icon={<TrendingUp className="text-teal-500" />}
        />
        <StatCard
          title={t("totalOutlets")}
          value={stats.totalOutlets || 0}
          subtitle={t("activeLocationsSubtitle")}
          icon={<Store className="text-purple-500" />}
        />
        <StatCard
          title={t("totalTechnicians")}
          value={(stats.internalTechs || 0) + (stats.externalTechs || 0)}
          subtitle={t("techBreakdownSubtitle", {
            internal: stats.internalTechs || 0,
            external: stats.externalTechs || 0,
          })}
          icon={<Users className="text-indigo-500" />}
        />
        <StatCard
          title={t("urgentAttention")}
          value={stats.urgentJobs || 0}
          subtitle={t("urgentPrioritySubtitle")}
          icon={
            <AlertTriangle
              className={
                stats.urgentJobs > 0 ? "text-red-500" : "text-slate-400"
              }
            />
          }
          alert={stats.urgentJobs > 0}
        />
      </div>

      {/* Live Fleet Tracking Widget */}
      <div className="mt-8 mb-8">
        <FleetTrackingWidget />
      </div>

      {/* Operations Overview */}
      <Card className="rounded-3xl border-0 shadow-sm bg-white/90 backdrop-blur-xl mt-8 border-t border-slate-100 overflow-hidden relative">
        <div className="absolute top-0 end-0 w-64 h-64 bg-brand-100 opacity-20 blur-3xl rounded-full mix-blend-multiply" />
        <CardHeader className="pb-4 border-b border-slate-100/50 bg-slate-50/30">
          <CardTitle className="text-lg font-bold font-heading flex items-center gap-2">
            <div className="p-2 rounded-xl bg-slate-100 text-slate-700">
              <Briefcase size={18} />
            </div>
            {t("operationsSnapshot")}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          <div className="grid gap-6 md:grid-cols-3">
            <div className="relative overflow-hidden flex flex-col bg-slate-50/50 p-6 rounded-2xl border border-slate-100 shadow-sm transition-all hover:bg-white hover:shadow-md group">
              <div className="absolute -end-4 -top-4 w-24 h-24 bg-blue-100 opacity-50 blur-2xl rounded-full group-hover:scale-110 transition-transform" />
              <span className="text-xs font-medium text-slate-500 tracking-wide uppercase relative z-10">
                {t("awaitingAssignment")}
              </span>
              <div className="flex items-end gap-3 mt-3 relative z-10">
                <span className="text-3xl font-semibold font-heading text-blue-900 drop-shadow-sm">
                  {stats.awaitingAssignment || 0}
                </span>
                <span className="text-xs font-semibold text-blue-600 bg-blue-100 px-2 py-1 rounded-md mb-1">
                  {t("needsTech")}
                </span>
              </div>
            </div>

            <div
              className={`relative overflow-hidden flex flex-col bg-slate-50/50 p-6 rounded-2xl border shadow-sm transition-all hover:bg-white hover:shadow-md group ${stats.overdueJobs > 0 ? "border-red-200" : "border-slate-100"}`}
            >
              <div
                className={`absolute -end-4 -top-4 w-24 h-24 blur-2xl rounded-full group-hover:scale-110 transition-transform ${stats.overdueJobs > 0 ? "bg-red-100 opacity-70" : "bg-slate-200 opacity-30"}`}
              />
              <span className="text-xs font-medium text-slate-500 tracking-wide uppercase relative z-10">
                {t("overdueJobs")}
              </span>
              <div className="flex items-end gap-3 mt-3 relative z-10">
                <span
                  className={`text-3xl font-semibold font-heading drop-shadow-sm ${stats.overdueJobs > 0 ? "text-red-600" : "text-slate-700"}`}
                >
                  {stats.overdueJobs || 0}
                </span>
                {stats.overdueJobs > 0 && (
                  <span className="text-xs font-semibold text-red-700 bg-red-100 px-2 py-1 rounded-md mb-1 flex items-center gap-1">
                    <AlertTriangle size={12} /> {t("actionReq")}
                  </span>
                )}
              </div>
            </div>

            <div
              className={`relative overflow-hidden flex flex-col bg-slate-50/50 p-6 rounded-2xl border shadow-sm transition-all hover:bg-white hover:shadow-md group ${stats.unsatisfiedJobs > 0 ? "border-orange-200" : "border-slate-100"}`}
            >
              <div
                className={`absolute -end-4 -top-4 w-24 h-24 blur-2xl rounded-full group-hover:scale-110 transition-transform ${stats.unsatisfiedJobs > 0 ? "bg-orange-100 opacity-70" : "bg-slate-200 opacity-30"}`}
              />
              <span className="text-xs font-medium text-slate-500 tracking-wide uppercase relative z-10">
                {t("unsatisfiedJobs")}
              </span>
              <div className="flex items-end gap-3 mt-3 relative z-10">
                <span
                  className={`text-3xl font-semibold font-heading drop-shadow-sm ${stats.unsatisfiedJobs > 0 ? "text-orange-600" : "text-slate-700"}`}
                >
                  {stats.unsatisfiedJobs || 0}
                </span>
                {stats.unsatisfiedJobs > 0 && (
                  <span className="text-xs font-semibold text-orange-700 bg-orange-100 px-2 py-1 rounded-md mb-1 flex items-center gap-1">
                    <AlertTriangle size={12} /> {t("review")}
                  </span>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Analytics Charts */}
      <div className="grid gap-8 lg:grid-cols-3">
        <Card className="lg:col-span-2 rounded-3xl border-0 shadow-sm bg-white/90 backdrop-blur-xl overflow-hidden">
          <CardHeader className="bg-slate-50/50 border-b border-slate-100/50">
            <CardTitle className="text-base font-bold font-heading text-slate-700 flex items-center gap-2">
              <div className="p-2 rounded-xl bg-indigo-100 text-indigo-600">
                <TrendingUp size={18} />
              </div>
              {t("jobVolume")}{" "}
              <span className="text-sm font-normal text-slate-500 ms-1">
                {t("last7Days")}
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="h-[320px] p-6">
            <ResponsiveContainer
              width="100%"
              height="100%"
              minWidth={0}
              minHeight={0}
            >
              <AreaChart
                data={stats.trendData || []}
                margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
              >
                <defs>
                  <linearGradient
                    id="colorJobsAdmin"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#4f46e5" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#f1f5f9"
                />
                <XAxis
                  dataKey="date"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: "#64748b", fontWeight: 600 }}
                  dy={10}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: "#64748b", fontWeight: 600 }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#ffffff",
                    borderRadius: "12px",
                    border: "1px solid #e2e8f0",
                    boxShadow: "0 10px 15px -3px rgb(0 0 0 / 0.1)",
                  }}
                  labelStyle={{
                    color: "#0f172a",
                    fontWeight: 800,
                    marginBottom: "6px",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="jobs"
                  stroke="#4f46e5"
                  strokeWidth={4}
                  fillOpacity={1}
                  fill="url(#colorJobsAdmin)"
                  activeDot={{
                    r: 6,
                    fill: "#4f46e5",
                    stroke: "#fff",
                    strokeWidth: 2,
                  }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="rounded-3xl border-0 shadow-sm bg-white/90 backdrop-blur-xl overflow-hidden flex flex-col">
          <CardHeader className="bg-slate-50/50 border-b border-slate-100/50">
            <CardTitle className="text-base font-bold font-heading text-slate-700 flex items-center gap-2">
              <div className="p-2 rounded-xl bg-cyan-100 text-cyan-600">
                <FileText size={18} />
              </div>
              {t("jobTypes")}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex-1 flex flex-col p-6">
            <div className="h-[200px]">
              <ResponsiveContainer
                width="100%"
                height="100%"
                minWidth={0}
                minHeight={0}
              >
                <PieChart>
                  <Pie
                    data={stats.jobTypes || []}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={80}
                    paddingAngle={6}
                    dataKey="value"
                    stroke="none"
                  >
                    {(stats.jobTypes || []).map((entry: any, index: number) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={COLORS[index % COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#ffffff",
                      borderRadius: "12px",
                      border: "1px solid #e2e8f0",
                      boxShadow: "0 10px 15px -3px rgb(0 0 0 / 0.1)",
                      fontWeight: "bold",
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex flex-wrap gap-2 justify-center mt-auto pt-4">
              {(stats.jobTypes || []).map((entry: any, index: number) => (
                <div
                  key={entry.name}
                  className="flex items-center text-xs font-semibold text-slate-700 bg-slate-50 px-2.5 py-1 rounded-full border border-slate-100"
                >
                  <div
                    className="w-2.5 h-2.5 rounded-full me-2 shadow-sm"
                    style={{ backgroundColor: COLORS[index % COLORS.length] }}
                  />
                  {entry.name}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Advanced Analytics Row */}
      <div className="grid gap-8 lg:grid-cols-2 mb-8">
        <Card className="rounded-3xl border-0 shadow-sm bg-white/90 backdrop-blur-xl overflow-hidden relative">
          <div className="absolute top-0 end-0 w-64 h-64 bg-amber-100 opacity-20 blur-3xl rounded-full mix-blend-multiply" />
          <CardHeader className="bg-slate-50/50 border-b border-slate-100/50 relative z-10">
            <CardTitle className="text-base font-bold font-heading text-slate-700 flex items-center gap-2">
              <div className="p-2 rounded-xl bg-amber-100 text-amber-600">
                <Star size={18} />
              </div>
              {t("ratingDistribution")}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6 pb-6 relative z-10">
            <div className="h-[250px] w-full">
              <ResponsiveContainer
                width="100%"
                height="100%"
                minWidth={0}
                minHeight={0}
              >
                <BarChart
                  data={stats.ratingDistribution || []}
                  layout="vertical"
                  margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    horizontal={false}
                    vertical={true}
                    stroke="#f1f5f9"
                  />
                  <XAxis
                    type="number"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#94a3b8", fontSize: 12 }}
                  />
                  <YAxis
                    dataKey="name"
                    type="category"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#475569", fontSize: 13, fontWeight: 600 }}
                    width={80}
                  />
                  <Tooltip
                    cursor={{ fill: "#f8fafc" }}
                    contentStyle={{
                      backgroundColor: "#ffffff",
                      borderRadius: "12px",
                      border: "1px solid #e2e8f0",
                      boxShadow: "0 10px 15px -3px rgb(0 0 0 / 0.1)",
                      fontWeight: "bold",
                    }}
                  />
                  <Bar
                    dataKey="value"
                    fill="#f59e0b"
                    radius={[0, 6, 6, 0]}
                    barSize={24}
                  >
                    {(stats.ratingDistribution || []).map(
                      (entry: any, index: number) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={
                            [
                              "#ef4444",
                              "#f97316",
                              "#eab308",
                              "#84cc16",
                              "#22c55e",
                            ][parseInt(entry.name.charAt(0)) - 1] || "#f59e0b"
                          }
                        />
                      ),
                    )}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-3xl border-0 shadow-sm bg-white/90 backdrop-blur-xl overflow-hidden relative">
          <div className="absolute top-0 end-0 w-64 h-64 bg-rose-100 opacity-20 blur-3xl rounded-full mix-blend-multiply" />
          <CardHeader className="bg-slate-50/50 border-b border-slate-100/50 relative z-10">
            <CardTitle className="text-base font-bold font-heading text-slate-700 flex items-center gap-2">
              <div className="p-2 rounded-xl bg-rose-100 text-rose-600">
                <AlertTriangle size={18} />
              </div>
              {t("jobsByPriority")}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6 pb-6 relative z-10 flex flex-col items-center justify-center">
            <div className="h-[250px] w-full">
              <ResponsiveContainer
                width="100%"
                height="100%"
                minWidth={0}
                minHeight={0}
              >
                <PieChart>
                  <Pie
                    data={stats.priorityBreakdown || []}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={90}
                    paddingAngle={4}
                    dataKey="value"
                    stroke="none"
                  >
                    {(stats.priorityBreakdown || []).map(
                      (entry: any, index: number) => {
                        const colors: Record<string, string> = {
                          Urgent: "#ef4444",
                          High: "#f97316",
                          Medium: "#3b82f6",
                          Low: "#10b981",
                        };
                        return (
                          <Cell
                            key={`cell-${index}`}
                            fill={colors[entry.name] || "#94a3b8"}
                          />
                        );
                      },
                    )}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#ffffff",
                      borderRadius: "12px",
                      border: "1px solid #e2e8f0",
                      boxShadow: "0 10px 15px -3px rgb(0 0 0 / 0.1)",
                      fontWeight: "bold",
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex flex-wrap gap-3 justify-center mt-auto pt-2">
              {(stats.priorityBreakdown || []).map((entry: any) => {
                const colors: Record<string, string> = {
                  Urgent: "#ef4444",
                  High: "#f97316",
                  Medium: "#3b82f6",
                  Low: "#10b981",
                };
                return (
                  <div
                    key={entry.name}
                    className="flex items-center text-xs font-semibold text-slate-700 bg-slate-50 px-2.5 py-1.5 rounded-lg border border-slate-100"
                  >
                    <div
                      className="w-2.5 h-2.5 rounded-full me-2 shadow-sm"
                      style={{
                        backgroundColor: colors[entry.name] || "#94a3b8",
                      }}
                    />
                    {entry.name}: {entry.value}
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        <Card className="rounded-3xl border-0 shadow-sm bg-white/90 backdrop-blur-xl overflow-hidden">
          <CardHeader className="bg-slate-50/50 border-b border-slate-100/50">
            <CardTitle className="text-base font-bold font-heading text-slate-700 flex items-center gap-2">
              <div className="p-2 rounded-xl bg-sky-100 text-sky-600">
                <CheckCircle size={18} />
              </div>
              {t("jobsByStatus")}
            </CardTitle>
          </CardHeader>
          <CardContent className="h-[320px] p-6">
            <ResponsiveContainer
              width="100%"
              height="100%"
              minWidth={0}
              minHeight={0}
            >
              <BarChart
                data={stateData}
                margin={{ top: 10, right: 10, left: -20, bottom: 20 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#f1f5f9"
                />
                <XAxis
                  dataKey="name"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: "#64748b", fontWeight: 600 }}
                  angle={-35}
                  textAnchor="end"
                  dy={10}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: "#64748b", fontWeight: 600 }}
                />
                <Tooltip
                  cursor={{ fill: "#f8fafc" }}
                  contentStyle={{
                    backgroundColor: "#ffffff",
                    borderRadius: "12px",
                    border: "1px solid #e2e8f0",
                    boxShadow: "0 10px 15px -3px rgb(0 0 0 / 0.1)",
                    fontWeight: "bold",
                  }}
                />
                <Bar
                  dataKey="value"
                  fill="#0ea5e9"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={45}
                />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Technician Leaderboard */}
        <Card className="lg:col-span-2 rounded-3xl border-0 shadow-sm bg-white/90 backdrop-blur-xl overflow-hidden">
          <CardHeader className="bg-slate-50/50 border-b border-slate-100/50">
            <CardTitle className="text-base font-bold font-heading text-slate-700 flex items-center gap-2">
              <div className="p-2 rounded-xl bg-amber-100 text-amber-600">
                <Star size={18} />
              </div>
              {t("topTechnicians")}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <div className="space-y-3">
              {stats.leaderboard?.length === 0 && (
                <p className="text-sm font-semibold text-slate-500 bg-slate-50 p-4 rounded-xl text-center">
                  {t("noTechniciansFound")}
                </p>
              )}
              {stats.leaderboard?.map((tech: any, index: number) => (
                <div
                  key={tech.id}
                  className="flex items-center justify-between p-4 bg-white rounded-2xl border border-slate-100 hover:border-brand-200 hover:shadow-md transition-all shadow-sm group"
                >
                  <div className="flex items-center gap-4">
                    <div className="flex items-center justify-center w-8 h-8 rounded-full bg-slate-100 text-xs font-medium text-slate-500 group-hover:bg-brand-100 group-hover:text-brand-600 transition-colors">
                      #{index + 1}
                    </div>
                    <Avatar className="h-10 w-10 border-2 border-white shadow-sm">
                      <AvatarImage src={tech.profilePhotoUrl || undefined} />
                      <AvatarFallback className="bg-gradient-to-br from-brand-100 to-brand-200 text-brand-700 font-bold">
                        {tech.name.substring(0, 2).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <p className="font-medium text-slate-700">{tech.name}</p>
                  </div>
                  <div className="text-[13px] font-semibold bg-slate-50 px-4 py-2 rounded-xl border border-slate-100 group-hover:border-brand-100 transition-colors">
                    <span className="text-brand-600 text-lg">
                      {tech._count.assignedJobs}
                    </span>{" "}
                    <span className="text-slate-500">{t("jobsCompleted")}</span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Actionable Items */}
      <div className="grid gap-8 lg:grid-cols-2 mt-8">
        <Card className="rounded-3xl border-0 shadow-sm bg-white/90 backdrop-blur-xl overflow-hidden">
          <CardHeader className="flex flex-row items-center justify-between pb-4 border-b border-slate-100/50 bg-slate-50/50 px-8 pt-6">
            <CardTitle className="text-lg font-bold font-heading text-slate-700 flex items-center gap-2">
              <div className="p-2 rounded-xl bg-purple-100 text-purple-600">
                <Clock size={18} />
              </div>
              {t("recentJobs")}
            </CardTitle>
            <Button
              variant="ghost"
              size="sm"
              asChild
              className="hover:bg-brand-50 rounded-xl font-medium text-brand-600 transition-colors"
            >
              <Link href="/jobs">
                {t("viewAll")}{" "}
                <ArrowRight className="rtl:rotate-180 w-4 h-4 ms-1" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="p-6">
            <div className="space-y-3">
              {stats.recentJobs?.length === 0 && (
                <p className="text-sm font-semibold text-slate-500 bg-slate-50 p-4 rounded-xl text-center">
                  {t("noRecentJobs")}
                </p>
              )}
              {stats.recentJobs?.map((job: any) => (
                <div
                  key={job.id}
                  className="group flex flex-col sm:flex-row sm:items-center justify-between p-5 bg-white rounded-2xl border border-slate-100 hover:border-brand-200 hover:shadow-md transition-all duration-300 cursor-pointer"
                >
                  <div className="mb-3 sm:mb-0">
                    <p className="font-medium text-slate-700 text-base">
                      {job.outlet?.name || t("unknownOutlet")}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      <Badge
                        variant="outline"
                        className="text-[10px] font-medium text-slate-600 border-slate-200 bg-slate-50"
                      >
                        {job.jobType?.name}
                      </Badge>
                      <span className="text-slate-300">•</span>
                      <span className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
                        <User size={12} />{" "}
                        {job.technician?.name || t("unassigned")}
                      </span>
                    </div>
                  </div>
                  <span className="text-[11px] font-medium uppercase tracking-widest px-4 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-700 shadow-sm group-hover:bg-brand-50 group-hover:text-brand-700 group-hover:border-brand-200 transition-colors w-fit">
                    {tState(job.state)}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-3xl border-0 shadow-sm bg-white/90 backdrop-blur-xl overflow-hidden border-t-4 border-t-rose-500">
          <CardHeader className="flex flex-row items-center justify-between pb-4 border-b border-slate-100/50 bg-slate-50/50 px-8 pt-6">
            <CardTitle className="text-lg font-bold font-heading text-slate-700 flex items-center gap-2">
              <div className="p-2 rounded-xl bg-rose-100 text-rose-600">
                <AlertTriangle size={18} />
              </div>
              {t("actionableServiceRequests")}
            </CardTitle>
            <Button
              variant="ghost"
              size="sm"
              asChild
              className="hover:bg-brand-50 rounded-xl font-medium text-brand-600 transition-colors"
            >
              <Link href="/service-requests">
                {t("viewAll")}{" "}
                <ArrowRight className="rtl:rotate-180 w-4 h-4 ms-1" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="p-6">
            <div className="space-y-3">
              {stats.activeRequests?.length === 0 && (
                <p className="text-sm font-semibold text-slate-500 bg-slate-50 p-4 rounded-xl text-center">
                  {t("noPendingRequests")}
                </p>
              )}
              {stats.activeRequests?.map((req: any) => (
                <div
                  key={req.id}
                  className="group flex items-center justify-between p-5 bg-white rounded-2xl border border-slate-100 hover:border-rose-200 hover:bg-rose-50/30 hover:shadow-md transition-all duration-300 cursor-pointer"
                >
                  <div className="pe-4">
                    <p className="font-medium text-slate-700 text-base">
                      {req.outlet?.name || t("unknownOutlet")}
                    </p>
                    <p className="text-sm text-slate-600 mt-1 line-clamp-1 font-medium">
                      {req.issueDescription || req.description}
                    </p>
                  </div>
                  <Badge className="shrink-0 shadow-sm border-0 px-4 py-2 text-[11px] uppercase font-bold tracking-widest bg-rose-500 text-white hover:bg-rose-600 rounded-xl">
                    {t("needsReview")}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function OperationsDashboard({ stats }: { stats: any }) {
  const t = useTranslations("Dashboard");
  const tState = useTranslations("JobStates");
  const tService = useTranslations("ServiceRequests");
  if (!stats) return null;

  return (
    <div className="space-y-6">
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title={t("activeJobs")}
          value={stats.activeJobs || 0}
          subtitle={t("awaitingAssignmentSubtitle", {
            count: stats.awaitingAssignment || 0,
          })}
          icon={<Briefcase className="text-brand-500" />}
          urgent={true}
        />
        <StatCard
          title={t("awaitingAssignment")}
          value={stats.awaitingAssignment || 0}
          subtitle={t("needATechnician")}
          icon={<Users className="text-blue-500" />}
        />
        <StatCard
          title={t("overdueJobs")}
          value={stats.overdueJobs || 0}
          subtitle={t("pastScheduledWindow")}
          icon={<Clock className="text-red-500" />}
          alert={stats.overdueJobs > 0}
        />
        <StatCard
          title={t("unsatisfiedJobsTitle")}
          value={stats.unsatisfiedJobs || 0}
          subtitle={t("ratingSubtitle")}
          icon={<AlertTriangle className="text-orange-500" />}
          alert={stats.unsatisfiedJobs > 0}
        />
      </div>

      {/* Live Fleet Tracking Widget */}
      <div className="mt-8 mb-8">
        <FleetTrackingWidget />
      </div>

      <div className="grid gap-6 lg:grid-cols-1">
        <Card>
          <CardHeader>
            <CardTitle>{t("jobVolume7Days")}</CardTitle>
          </CardHeader>
          <CardContent className="h-[300px]">
            <ResponsiveContainer
              width="100%"
              height="100%"
              minWidth={0}
              minHeight={0}
            >
              <AreaChart
                data={stats.trendData || []}
                margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="colorJobsOps" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#4f46e5" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#e2e8f0"
                />
                <XAxis
                  dataKey="date"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: "#64748b" }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: "#64748b" }}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: "8px",
                    border: "none",
                    boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
                  }}
                  labelStyle={{
                    color: "#64748b",
                    fontWeight: 600,
                    marginBottom: "4px",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="jobs"
                  stroke="#4f46e5"
                  strokeWidth={3}
                  fillOpacity={1}
                  fill="url(#colorJobsOps)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-8 lg:grid-cols-1 mt-8">
        <Card className="rounded-3xl border-0 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.06)] bg-white/90 backdrop-blur-xl">
          <CardHeader className="flex flex-row items-center justify-between pb-4 border-b border-slate-100/50 mb-4 px-8 pt-8">
            <CardTitle className="text-lg font-bold text-slate-700">
              {t("recentJobs")}
            </CardTitle>
            <Button
              variant="ghost"
              size="sm"
              asChild
              className="hover:bg-brand-50 rounded-xl font-medium text-brand-600 transition-colors"
            >
              <Link href="/jobs">
                {t("viewAll")}{" "}
                <ArrowRight className="rtl:rotate-180 w-4 h-4 ms-1" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="px-8 pb-8">
            <div className="space-y-2">
              {stats.recentJobs?.length === 0 && (
                <p className="text-sm text-slate-500 font-medium">
                  {t("noRecentJobs")}
                </p>
              )}
              {stats.recentJobs?.map((job: any) => (
                <div
                  key={job.id}
                  className="group flex items-center justify-between p-4 rounded-2xl hover:bg-slate-50 transition-all duration-300 hover:translate-x-1 cursor-pointer"
                >
                  <div>
                    <p className="font-bold text-slate-700 text-sm">
                      {job.outlet?.name || t("unknownOutlet")}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xs text-slate-500 font-medium">
                        {job.jobType?.name}
                      </span>
                      <span className="text-slate-300">•</span>
                      <span className="text-xs font-semibold text-slate-600">
                        {job.technician?.name || t("unassigned")}
                      </span>
                    </div>
                  </div>
                  <span className="text-[10px] font-medium uppercase tracking-wider px-2.5 py-1 rounded-md border border-slate-200 bg-white text-slate-700 shadow-sm shrink-0">
                    {tState(job.state)}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function OutletDashboard({ stats }: { stats: any }) {
  const t = useTranslations("Dashboard");
  const tState = useTranslations("JobStates");
  const tService = useTranslations("ServiceRequests");

  if (!stats) return null;

  return (
    <div className="space-y-6">
      {/* 1. KPIs */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title={t("activeMaintenance")}
          value={stats.activeMaintenanceIssues || 0}
          subtitle={t("ongoingJobs")}
          icon={<AlertTriangle className="text-orange-500" />}
          urgent={stats.activeMaintenanceIssues > 0}
        />
        <StatCard
          title={t("activeVendors")}
          value={stats.totalVendorsCount || 0}
          subtitle={t("vendorsEngaged")}
          icon={<Store className="text-brand-500" />}
        />
        <StatCard
          title={t("activeAmcs")}
          value={stats.activeAmcContracts || 0}
          subtitle={t("contractsProtectingAssets")}
          icon={<CheckCircle className="text-emerald-500" />}
        />
        <StatCard
          title={t("avgTurnaround")}
          value={`${stats.avgTurnaroundHours || 0}h`}
          subtitle={t("resolutionTime")}
          icon={<Clock className="text-blue-500" />}
        />
      </div>

      {/* 2. Secondary KPIs */}
      <div className="grid gap-6 md:grid-cols-3 mt-6">
        <StatCard
          title={t("pendingReviews")}
          value={stats.awaitingReviewJobs?.length || 0}
          subtitle={t("awaitingYourFeedback")}
          icon={<Star className="text-amber-500" />}
          urgent={(stats.awaitingReviewJobs?.length || 0) > 0}
        />
        <StatCard
          title={t("upcomingScheduleTitle")}
          value={stats.upcomingJobs?.length || 0}
          subtitle={t("scheduledVisits")}
          icon={<Clock className="text-indigo-500" />}
        />
        <StatCard
          title={t("completed")}
          value={stats.completedJobsCount || 0}
          subtitle={t("jobsCompleted")}
          icon={<Briefcase className="text-blue-500" />}
        />
      </div>

      {/* Awaiting Review Banner */}
      {stats.awaitingReviewJobs?.length > 0 && (
        <div className="mt-8 bg-amber-50 border border-amber-200 rounded-3xl p-6 flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-amber-100 flex items-center justify-center">
              <Star className="text-amber-600 w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-amber-900">
                {t("awaitingYourReview")}
              </h3>
              <p className="text-amber-700 text-sm mt-1">
                {t("youHaveJobsToRate", {
                  count: stats.awaitingReviewJobs.length,
                })}
              </p>
            </div>
          </div>
          <Button
            className="bg-amber-500 hover:bg-amber-600 text-white rounded-xl"
            asChild
          >
            <Link href="/jobs">{t("rateNow")}</Link>
          </Button>
        </div>
      )}

      {/* Status & Assignment Row */}
      <div className="grid gap-8 lg:grid-cols-2 mt-8">
        <Card className="rounded-3xl border-0 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.06)] bg-white/90 backdrop-blur-xl">
          <CardHeader className="pb-4 border-b border-slate-100/50 mb-4 px-8 pt-8">
            <CardTitle className="text-base font-bold text-slate-700 flex items-center gap-2">
              <div className="p-2 rounded-xl bg-blue-100 text-blue-600">
                <Briefcase size={18} />
              </div>
              {t("jobsByStatus")}
            </CardTitle>
          </CardHeader>
          <CardContent className="px-8 pb-8 h-[340px] flex flex-col">
            {stats.jobsByState && Object.keys(stats.jobsByState).length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={Object.entries(stats.jobsByState).map(([name, value]) => ({ name, value }))}
                  margin={{ top: 10, right: 10, left: -20, bottom: 45 }}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "#64748b", fontWeight: 600 }} angle={-35} textAnchor="end" dy={15} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "#64748b", fontWeight: 600 }} />
                  <Tooltip
                    cursor={{ fill: "#f8fafc" }}
                    contentStyle={{ borderRadius: "12px", border: "1px solid #e2e8f0", boxShadow: "0 10px 15px -3px rgb(0 0 0 / 0.1)", fontWeight: "bold" }}
                  />
                  <Bar dataKey="value" fill="#0ea5e9" radius={[6, 6, 0, 0]} maxBarSize={45} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-slate-400">
                {t("noData")}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="rounded-3xl border-0 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.06)] bg-white/90 backdrop-blur-xl">
          <CardHeader className="pb-4 border-b border-slate-100/50 mb-4 px-8 pt-8">
            <CardTitle className="text-base font-bold text-slate-700 flex items-center gap-2">
              <div className="p-2 rounded-xl bg-purple-100 text-purple-600">
                <Users size={18} />
              </div>
              {t("workDoneBy")}
            </CardTitle>
          </CardHeader>
          <CardContent className="px-8 pb-8 h-[340px] flex flex-col">
            {stats.resolutionSource?.length > 0 ? (
              <div className="flex-1 min-h-0 relative">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={stats.resolutionSource} cx="50%" cy="50%" innerRadius={75} outerRadius={100} paddingAngle={5} dataKey="value">
                    {stats.resolutionSource.map((entry: any, index: number) => (
                      <Cell key={`cell-${index}`} fill={["#0ea5e9", "#8b5cf6", "#10b981"][index % 3]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: "12px", border: "none", boxShadow: "0 10px 25px -5px rgba(0,0,0,0.1)" }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="flex-1 flex items-center justify-center text-slate-400">{t("noData")}</div>
            )}
            <div className="flex justify-center flex-wrap gap-4 mt-6 pt-4 border-t border-slate-50">
              {stats.resolutionSource?.map((entry: any, index: number) => (
                <div key={entry.name} className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: ["#0ea5e9", "#8b5cf6", "#10b981"][index % 3] }} />
                  {entry.name}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quality & Category Row */}
      <div className="grid gap-8 lg:grid-cols-2 mt-8">
        <Card className="rounded-3xl border-0 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.06)] bg-white/90 backdrop-blur-xl">
          <CardHeader className="pb-4 border-b border-slate-100/50 mb-4 px-8 pt-8">
            <CardTitle className="text-base font-bold text-slate-700 flex items-center gap-2">
              <div className="p-2 rounded-xl bg-amber-100 text-amber-600">
                <Star size={18} />
              </div>
              {t("satisfactionMetrics")}
            </CardTitle>
          </CardHeader>
          <CardContent className="px-8 pb-8 flex flex-col justify-center h-[340px]">
            <div className="flex flex-col items-center justify-center gap-6">
               <div className="flex items-center justify-center gap-8 w-full">
                  <div className="text-center p-6 bg-emerald-50/50 rounded-2xl border border-emerald-100 flex-1">
                    <ThumbsUp className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                    <h4 className="text-4xl font-black text-emerald-600 mb-1">{stats.satisfiedJobsCount || 0}</h4>
                    <p className="text-xs font-bold uppercase tracking-wider text-emerald-600/70">{t("satisfiedJobs")}</p>
                  </div>
                  <div className="text-center p-6 bg-orange-50/50 rounded-2xl border border-orange-100 flex-1">
                    <AlertTriangle className="w-8 h-8 text-orange-500 mx-auto mb-2" />
                    <h4 className="text-4xl font-black text-orange-600 mb-1">{stats.unsatisfiedJobsCount || 0}</h4>
                    <p className="text-xs font-bold uppercase tracking-wider text-orange-600/70">{t("unsatisfiedJobsText")}</p>
                  </div>
               </div>
               <p className="text-sm font-semibold text-slate-500 text-center">
                 {t("basedOnRatingsFor")} <span className="text-slate-800">{stats.completedJobsCount || 0}</span> {t("completedJobsLowercase")}
               </p>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-3xl border-0 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.06)] bg-white/90 backdrop-blur-xl">
          <CardHeader className="pb-4 border-b border-slate-100/50 mb-4 px-8 pt-8">
            <CardTitle className="text-base font-bold text-slate-700 flex items-center gap-2">
              <div className="p-2 rounded-xl bg-indigo-100 text-indigo-600">
                <FileText size={18} />
              </div>
              {t("distinctJobTypes")}
            </CardTitle>
          </CardHeader>
          <CardContent className="px-8 pb-8 h-[340px] flex flex-col">
            {stats.jobsByCategory?.length > 0 ? (
              <div className="flex-1 min-h-0 relative">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={stats.jobsByCategory} cx="50%" cy="50%" innerRadius={75} outerRadius={100} paddingAngle={6} dataKey="value" stroke="none">
                    {stats.jobsByCategory.map((entry: any, index: number) => (
                      <Cell key={`cell-${index}`} fill={["#0ea5e9", "#8b5cf6", "#10b981", "#f59e0b", "#ef4444", "#ec4899"][index % 6]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ backgroundColor: "#ffffff", borderRadius: "12px", border: "1px solid #e2e8f0", boxShadow: "0 10px 15px -3px rgb(0 0 0 / 0.1)", fontWeight: "bold" }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="flex-1 flex items-center justify-center text-slate-400">{t("noData")}</div>
            )}
            <div className="flex justify-center flex-wrap gap-2 mt-6 pt-4 border-t border-slate-50">
              {stats.jobsByCategory?.map((entry: any, index: number) => (
                <div key={entry.name} className="flex items-center text-[10px] font-semibold text-slate-700 bg-slate-50 px-2.5 py-1 rounded-full border border-slate-100">
                  <div className="w-2.5 h-2.5 rounded-full me-2 shadow-sm" style={{ backgroundColor: ["#0ea5e9", "#8b5cf6", "#10b981", "#f59e0b", "#ef4444", "#ec4899"][index % 6] }} />
                  {entry.name}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Vendors & AMC Row */}
      <div className="grid gap-8 lg:grid-cols-2 mt-8">
        <Card className="rounded-3xl border-0 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.06)] bg-white/90 backdrop-blur-xl">
          <CardHeader className="pb-4 border-b border-slate-100/50 mb-4 px-8 pt-8">
            <CardTitle className="text-base font-bold text-slate-700 flex items-center gap-2">
              <div className="p-2 rounded-xl bg-emerald-100 text-emerald-600">
                <Store size={18} />
              </div>
              {t("topVendors")}
            </CardTitle>
          </CardHeader>
          <CardContent className="px-8 pb-8">
            <div className="space-y-3">
              {stats.topVendors?.length === 0 && (
                <p className="text-sm text-slate-500 font-medium">
                  {t("noVendorsUsed")}
                </p>
              )}
              {stats.topVendors?.map((vendor: any) => (
                <div key={vendor.id} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100 hover:border-slate-200 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold">
                      {vendor.name.charAt(0)}
                    </div>
                    <div>
                      <p className="font-semibold text-slate-700 text-sm">
                        {vendor.name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {vendor.jobs} {t("jobsCompleted")}
                      </p>
                    </div>
                  </div>
                  <Badge className={vendor.active ? "bg-white border border-emerald-200 text-emerald-700 shadow-sm" : "bg-slate-50 border border-slate-200 text-slate-500 shadow-sm"}>
                    {vendor.active ? t("active") : t("inactive")}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-3xl border-0 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.06)] bg-white/90 backdrop-blur-xl">
          <CardHeader className="pb-4 border-b border-slate-100/50 mb-4 px-8 pt-8">
            <CardTitle className="text-base font-bold text-slate-700 flex items-center gap-2">
              <div className="p-2 rounded-xl bg-teal-100 text-teal-600">
                <CheckCircle size={18} />
              </div>
              {t("amcUtilization")}
            </CardTitle>
          </CardHeader>
          <CardContent className="px-8 pb-8">
            <div className="space-y-4">
              {stats.amcUtilization?.length === 0 && (
                <p className="text-sm text-slate-500 font-medium">
                  {t("noActiveAmcs")}
                </p>
              )}
              {stats.amcUtilization?.map((amc: any) => (
                <div key={amc.id} className="space-y-2">
                  <div className="flex justify-between text-sm font-medium">
                    <span className="text-slate-700">
                      {amc.contractName || amc.contractNumber}
                    </span>
                    <span className="text-slate-500">
                      {amc.usedServices} / {amc.totalServices} {t("services")}
                    </span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-brand-500 rounded-full transition-all"
                      style={{ width: `${Math.min(100, (amc.usedServices / (amc.totalServices || 1)) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity Section */}
      <div className="grid gap-8 lg:grid-cols-1 mt-8">
        <Card className="rounded-3xl border-0 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.06)] bg-white/90 backdrop-blur-xl">
          <CardHeader className="flex flex-row items-center justify-between pb-4 border-b border-slate-100/50 px-8 pt-8">
            <CardTitle className="text-base font-bold text-slate-700 flex items-center gap-2">
              <div className="p-2 rounded-xl bg-brand-100 text-brand-600">
                <Clock size={18} />
              </div>
              {t("recentJobsHistory")}
            </CardTitle>
            <Button
              variant="ghost"
              size="sm"
              asChild
              className="hover:bg-brand-50 rounded-xl font-medium text-brand-600 transition-colors"
            >
              <Link href="/jobs">
                {t("viewAll")} <ArrowRight className="rtl:rotate-180 w-4 h-4 ms-1" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="px-8 pb-8 pt-4">
            <div className="space-y-3">
              {stats.recentJobs?.length === 0 && (
                <p className="text-sm text-slate-500 font-medium">
                  {t("noRecentJobs")}
                </p>
              )}
              {stats.recentJobs?.slice(0, 5).map((job: any) => (
                <div
                  key={job.id}
                  className="group flex flex-col sm:flex-row sm:items-center justify-between p-5 bg-white rounded-2xl border border-slate-100 hover:border-brand-200 hover:shadow-md transition-all duration-300 cursor-pointer"
                >
                  <div className="mb-3 sm:mb-0">
                    <p className="font-bold text-slate-700 text-base">
                      {job.jobType?.name || t("unknownJobType")}
                    </p>
                    <div className="flex items-center gap-2 mt-2">
                      <Badge variant="outline" className="text-[10px] font-medium text-slate-600 border-slate-200 bg-slate-50">
                        #{job.id.slice(-8).toUpperCase()}
                      </Badge>
                      <span className="text-slate-300">•</span>
                      <span className="text-[12px] font-semibold text-slate-600 flex items-center gap-1.5">
                        {job.technician?.profilePhotoUrl ? (
                          <Avatar className="w-5 h-5 shadow-sm border border-slate-200">
                            <AvatarImage src={job.technician.profilePhotoUrl} />
                          </Avatar>
                        ) : (
                          <div className="w-5 h-5 rounded-full bg-slate-200 flex items-center justify-center shadow-inner">
                            <User size={10} className="text-slate-500" />
                          </div>
                        )}
                        {job.technician?.name || (job.isExternal ? job.externalTechnician?.name || t("externalVendor") : t("unassigned"))}
                      </span>
                      <span className="text-slate-300">•</span>
                      <span className="text-xs text-slate-400 font-medium">
                        {format(new Date(job.updatedAt), "MMM d, h:mm a")}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {job.isExternal ? (
                      <span className="text-[10px] font-extrabold px-2 py-1 rounded bg-purple-50 text-purple-750 ring-1 ring-inset ring-purple-650/15 uppercase">EXT</span>
                    ) : (
                      <span className="text-[10px] font-extrabold px-2 py-1 rounded bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-650/15 uppercase">INT</span>
                    )}
                    <span className="text-[11px] font-bold uppercase tracking-widest px-4 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-700 shadow-sm shrink-0">
                      {tState(job.state)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function TechnicianDashboard({ stats }: { stats: any }) {
  const t = useTranslations("Dashboard");
  const tState = useTranslations("JobStates");
  if (!stats) return null;

  return (
    <div className="space-y-6">
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title={t("assignedJobs")}
          value={stats.assignedJobs || 0}
          subtitle={t("enRouteOrOnSite")}
          icon={<Briefcase className="text-brand-500" />}
          urgent={stats.assignedJobs > 0}
        />
        <StatCard
          title={t("inProgress")}
          value={stats.inProgressJobs || 0}
          subtitle={t("currentlyWorkingOn")}
          icon={<Clock className="text-blue-500" />}
        />
        <StatCard
          title={t("completed")}
          value={stats.completedThisWeek || 0}
          subtitle={t("thisWeek")}
          icon={<CheckCircle className="text-emerald-500" />}
        />
        <StatCard
          title={t("myRating")}
          value={stats.avgRating || "0.0"}
          subtitle={t("averageFeedback")}
          icon={<Star className="text-yellow-500" />}
        />
      </div>

      <div className="grid gap-8 lg:grid-cols-2 mt-8">
        <Card className="rounded-3xl border-0 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.06)] bg-white/90 backdrop-blur-xl">
          <CardHeader className="flex flex-row items-center justify-between pb-4 border-b border-slate-100/50 mb-4 px-8 pt-8">
            <CardTitle className="text-lg font-bold text-slate-700">
              {t("myScheduleUpcoming")}
            </CardTitle>
          </CardHeader>
          <CardContent className="px-8 pb-8">
            <div className="space-y-3">
              {stats.upcomingJobs?.length === 0 && (
                <p className="text-sm text-slate-500 font-medium">
                  {t("noUpcomingJobs")}
                </p>
              )}
              {stats.upcomingJobs?.map((job: any) => (
                <div
                  key={job.id}
                  className="group flex flex-col p-5 rounded-2xl hover:bg-brand-50 transition-all duration-300 hover:-translate-y-1 hover:shadow-md cursor-pointer border border-transparent hover:border-brand-100"
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[10px] font-medium uppercase tracking-wider px-2 py-1 rounded-md border border-slate-200 bg-white text-slate-700 shadow-sm">
                      {tState(job.state)}
                    </span>
                    <span className="text-[10px] font-medium text-brand-700 uppercase tracking-widest px-3 py-1 rounded-md bg-brand-100/50">
                      {job.scheduledStart
                        ? format(new Date(job.scheduledStart), "MMM d, h:mm a")
                        : t("asap")}
                    </span>
                  </div>
                  <p className="font-semibold text-slate-700 text-sm mb-1">
                    {job.jobType?.name}
                  </p>
                  <p className="text-xs font-semibold text-slate-500 flex items-center gap-1.5 mt-1">
                    <MapPin size={14} className="text-brand-400" />
                    {job.outlet?.name} - {job.outlet?.address}
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-3xl border-0 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.06)] bg-white/90 backdrop-blur-xl">
          <CardHeader className="flex flex-row items-center justify-between pb-4 border-b border-slate-100/50 mb-4 px-8 pt-8">
            <CardTitle className="text-lg font-bold text-slate-700">
              {t("recentlyCompleted")}
            </CardTitle>
          </CardHeader>
          <CardContent className="px-8 pb-8">
            <div className="space-y-2">
              {stats.recentCompleted?.length === 0 && (
                <p className="text-sm text-slate-500 font-medium">
                  {t("noRecentCompletedJobs")}
                </p>
              )}
              {stats.recentCompleted?.map((job: any) => (
                <div
                  key={job.id}
                  className="group flex items-center justify-between p-4 rounded-2xl hover:bg-slate-50 transition-all duration-300 hover:translate-x-1 cursor-pointer"
                >
                  <div>
                    <p className="font-semibold text-slate-700 text-sm">
                      {job.jobType?.name}
                    </p>
                    <p className="text-xs font-semibold text-slate-500 mt-1 flex items-center gap-1.5">
                      <Store size={14} className="text-brand-400" />
                      {job.outlet?.name}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1.5">
                    <Badge className="bg-emerald-400 text-emerald-950 hover:bg-emerald-500 shadow-sm border-0 px-3 py-0.5 text-[10px] uppercase font-bold tracking-wider">
                      {t("completed")}
                    </Badge>
                    {job.rating && (
                      <div className="flex items-center gap-0.5 text-amber-500 drop-shadow-sm">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            size={12}
                            className={
                              i < job.rating ? "fill-current" : "text-slate-200"
                            }
                          />
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function StatCard({ title, value, subtitle, icon, alert, urgent }: any) {
  let iconGradient =
    "bg-gradient-to-br from-blue-500 to-indigo-600 shadow-blue-500/30";
  let glowColor = "bg-blue-400";
  let hoverBorder = "group-hover:border-blue-200";

  if (alert) {
    iconGradient =
      "bg-gradient-to-br from-red-500 to-rose-600 shadow-red-500/30";
    glowColor = "bg-red-400";
    hoverBorder = "group-hover:border-red-200";
  } else if (urgent) {
    iconGradient =
      "bg-gradient-to-br from-orange-500 to-amber-600 shadow-orange-500/30";
    glowColor = "bg-orange-400";
    hoverBorder = "group-hover:border-orange-200";
  } else if (
    title.includes("Completed") ||
    title.includes("Rating") ||
    title.includes("Code Share")
  ) {
    iconGradient =
      "bg-gradient-to-br from-emerald-500 to-teal-600 shadow-emerald-500/30";
    glowColor = "bg-emerald-400";
    hoverBorder = "group-hover:border-emerald-200";
  } else if (title.includes("Total Tech") || title.includes("Pending Review")) {
    iconGradient =
      "bg-gradient-to-br from-purple-500 to-fuchsia-600 shadow-purple-500/30";
    glowColor = "bg-purple-400";
    hoverBorder = "group-hover:border-purple-200";
  } else if (
    title.includes("Utilization") ||
    title.includes("In Progress") ||
    title.includes("Open")
  ) {
    iconGradient =
      "bg-gradient-to-br from-cyan-500 to-blue-600 shadow-cyan-500/30";
    glowColor = "bg-cyan-400";
    hoverBorder = "group-hover:border-cyan-200";
  }

  const styledIcon = React.isValidElement(icon)
    ? React.cloneElement(icon as React.ReactElement<{ className?: string }>, {
        className: `w-5 h-5 text-white`,
      })
    : icon;

  return (
    <div
      className={`relative overflow-hidden rounded-3xl p-6 bg-white border border-slate-100 shadow-sm transition-all duration-500 hover:-translate-y-1 hover:shadow-lg ${hoverBorder} group cursor-default`}
    >
      <div
        className={`absolute -top-12 -end-12 w-32 h-32 rounded-full blur-[40px] transform group-hover:scale-150 transition-transform duration-700 ease-out opacity-20 ${glowColor}`}
      />

      <div className="relative z-10 flex justify-between items-start">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-slate-500 tracking-wide uppercase">
            {title}
          </p>
          <h3 className="text-3xl font-bold font-heading text-slate-800 tracking-tighter">
            {value}
          </h3>
        </div>
        <div
          className={`p-3 rounded-2xl ${iconGradient} shadow-lg group-hover:rotate-6 group-hover:scale-110 transition-all duration-500`}
        >
          {styledIcon}
        </div>
      </div>
      <p className="relative z-10 text-sm mt-5 font-medium text-slate-500 flex items-center gap-1.5 transition-colors">
        {subtitle}
      </p>
    </div>
  );
}
