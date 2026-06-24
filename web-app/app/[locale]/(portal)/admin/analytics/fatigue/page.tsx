'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Loader2, AlertTriangle, Car, Wrench } from "lucide-react";
import { Progress } from "@/components/ui/progress";

export default function FatigueAnalyticsPage() {
  const [matrix, setMatrix] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchFatigueData = async () => {
    try {
      const res = await fetch('/api/admin/analytics/fatigue');
      const data = await res.json();
      if (data.success) {
        setMatrix(data.matrix);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFatigueData();
  }, []);

  if (loading) {
    return <div className="flex h-[calc(100vh-80px)] items-center justify-center"><Loader2 className="animate-spin h-8 w-8 text-primary" /></div>;
  }

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-8">
      <div className="relative mb-6 pb-6 pt-4">
        <div className="absolute inset-0 bg-gradient-to-r from-brand-50 via-white to-transparent rounded-2xl -z-10 border border-brand-100/50 shadow-sm" />
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 py-4 px-6">
          <div className="flex items-center gap-4">
            <div className="hidden sm:flex h-12 w-12 rounded-xl bg-white border border-brand-100 shadow-sm items-center justify-center text-brand-600 shrink-0">
              <AlertTriangle size={24} />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-semibold text-slate-800 tracking-tight">
                Fatigue & Efficiency Risk
              </h1>
              <p className="text-slate-500 text-sm md:text-base mt-1 font-normal max-w-2xl">
                Monitor the ratio of Driving Time (Windshield Time) vs Working Time (Wrench Time) to identify inefficient routes and technician burnout risks over the last 7 days.
              </p>
            </div>
          </div>
        </div>
      </div>

      <Card className="shadow-md">
        <CardHeader>
          <CardTitle>Technician Risk Matrix</CardTitle>
          <CardDescription>Ranked by highest percentage of time spent driving.</CardDescription>
        </CardHeader>
        <CardContent>
          {matrix.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">No recent driving data found.</div>
          ) : (
            <div className="rounded-md border overflow-hidden">
              <Table>
                <TableHeader className="bg-slate-50 dark:bg-slate-900">
                  <TableRow>
                    <TableHead>Technician</TableHead>
                    <TableHead className="text-center">Total Jobs</TableHead>
                    <TableHead className="w-[30%]">Time Split (Drive vs Work)</TableHead>
                    <TableHead className="text-right">Total Hours</TableHead>
                    <TableHead className="text-center">Fatigue Risk</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {matrix.map((tech) => (
                    <TableRow key={tech.technicianId}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar className="h-8 w-8">
                            <AvatarImage src={tech.profilePhotoUrl || undefined} />
                            <AvatarFallback>{tech.technicianName.substring(0, 2).toUpperCase()}</AvatarFallback>
                          </Avatar>
                          <span className="font-medium">{tech.technicianName}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-center font-medium">{tech.jobsCount}</TableCell>
                      <TableCell>
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                            <span className="flex items-center gap-1 text-amber-600"><Car size={12}/> {tech.drivingHours}h ({tech.drivingRatio}%)</span>
                            <span className="flex items-center gap-1 text-emerald-600"><Wrench size={12}/> {tech.workingHours}h ({100 - tech.drivingRatio}%)</span>
                          </div>
                          <Progress value={tech.drivingRatio} className="h-2 bg-emerald-100" indicatorClassName={tech.fatigueLevel === 'High' ? 'bg-red-500' : tech.fatigueLevel === 'Moderate' ? 'bg-amber-500' : 'bg-amber-400'} />
                        </div>
                      </TableCell>
                      <TableCell className="text-right font-semibold">
                        {tech.totalHours}h
                      </TableCell>
                      <TableCell className="text-center">
                        {tech.fatigueLevel === 'Low' ? (
                          <Badge className="bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20 shadow-none border-0">Healthy</Badge>
                        ) : tech.fatigueLevel === 'Moderate' ? (
                          <Badge className="bg-amber-500/10 text-amber-600 hover:bg-amber-500/20 shadow-none border-0">Moderate Risk</Badge>
                        ) : (
                          <Badge className="bg-red-500/10 text-red-600 hover:bg-red-500/20 shadow-none border border-red-200">
                            <AlertTriangle className="h-3 w-3 mr-1" /> High Risk
                          </Badge>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
