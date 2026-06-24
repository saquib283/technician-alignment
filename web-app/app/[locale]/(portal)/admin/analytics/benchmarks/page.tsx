'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Loader2, TrendingUp, TrendingDown, Minus } from "lucide-react";

export default function BenchmarksPage() {
  const [globalAverages, setGlobalAverages] = useState<any[]>([]);
  const [selectedJobTypeId, setSelectedJobTypeId] = useState<string | null>(null);
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [globalAvgForType, setGlobalAvgForType] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);

  const fetchGlobalAverages = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/analytics/benchmarks');
      const data = await res.json();
      if (data.success) {
        setGlobalAverages(data.globalAverages);
        if (data.globalAverages.length > 0) {
          setSelectedJobTypeId(data.globalAverages[0].jobTypeId);
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGlobalAverages();
  }, []);

  const fetchLeaderboard = async (jobTypeId: string) => {
    setLeaderboardLoading(true);
    try {
      const res = await fetch(`/api/admin/analytics/benchmarks?jobTypeId=${jobTypeId}`);
      const data = await res.json();
      if (data.success) {
        setLeaderboard(data.leaderboard);
        setGlobalAvgForType(data.globalAvgForType);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLeaderboardLoading(false);
    }
  };

  useEffect(() => {
    if (selectedJobTypeId) {
      fetchLeaderboard(selectedJobTypeId);
    }
  }, [selectedJobTypeId]);

  if (loading) {
    return <div className="flex h-screen items-center justify-center"><Loader2 className="animate-spin h-8 w-8 text-primary" /></div>;
  }

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-8">
      <div className="relative mb-6 pb-6 pt-4">
        <div className="absolute inset-0 bg-gradient-to-r from-brand-50 via-white to-transparent rounded-2xl -z-10 border border-brand-100/50 shadow-sm" />
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 py-4 px-6">
          <div className="flex items-center gap-4">
            <div className="hidden sm:flex h-12 w-12 rounded-xl bg-white border border-brand-100 shadow-sm items-center justify-center text-brand-600 shrink-0">
              <TrendingUp size={24} />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-semibold text-slate-800 tracking-tight">
                Efficiency Benchmarks
              </h1>
              <p className="text-slate-500 text-sm md:text-base mt-1 font-normal max-w-2xl">
                Compare technician completion times against the global company average by Job Type.
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        <Card className="md:col-span-1 shadow-md">
          <CardHeader>
            <CardTitle>Select Job Type</CardTitle>
            <CardDescription>Filter analytics by specific job categories.</CardDescription>
          </CardHeader>
          <CardContent>
            <Select value={selectedJobTypeId || undefined} onValueChange={setSelectedJobTypeId}>
              <SelectTrigger>
                <SelectValue placeholder="Select a job type...">
                  {selectedJobTypeId ? globalAverages.find(g => g.jobTypeId === selectedJobTypeId)?.jobTypeName : null}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {globalAverages.map(g => (
                  <SelectItem key={g.jobTypeId} value={g.jobTypeId}>
                    {g.jobTypeName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {selectedJobTypeId && (
              <div className="mt-8 p-6 bg-slate-50 dark:bg-slate-900 rounded-xl border flex flex-col items-center justify-center text-center">
                <span className="text-sm font-semibold text-muted-foreground mb-2 uppercase tracking-wider">Company Average</span>
                <span className="text-5xl font-black text-primary">{globalAvgForType}</span>
                <span className="text-sm text-muted-foreground mt-2">minutes per job</span>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="md:col-span-2 shadow-md">
          <CardHeader>
            <CardTitle>Technician Leaderboard</CardTitle>
            <CardDescription>Ranked by average completion time for the selected job type.</CardDescription>
          </CardHeader>
          <CardContent>
            {leaderboardLoading ? (
              <div className="flex py-12 items-center justify-center"><Loader2 className="animate-spin h-8 w-8 text-primary" /></div>
            ) : leaderboard.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">No completed jobs found for this category.</div>
            ) : (
              <div className="rounded-md border overflow-hidden">
                <Table>
                  <TableHeader className="bg-slate-50 dark:bg-slate-900">
                    <TableRow>
                      <TableHead>Technician</TableHead>
                      <TableHead className="text-right">Jobs Done</TableHead>
                      <TableHead className="text-right">Avg Duration</TableHead>
                      <TableHead className="text-center">Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {leaderboard.map((tech) => (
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
                        <TableCell className="text-right">{tech.jobCount}</TableCell>
                        <TableCell className="text-right font-semibold">
                          {tech.avgDurationMins} min
                          <span className="text-xs text-muted-foreground ml-2">
                            ({tech.differenceFromAvg > 0 ? '+' : ''}{tech.differenceFromAvg})
                          </span>
                        </TableCell>
                        <TableCell className="text-center">
                          {tech.performanceStatus === 'Green' ? (
                            <Badge className="bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20 shadow-none"><TrendingDown className="h-3 w-3 mr-1" /> Fast</Badge>
                          ) : tech.performanceStatus === 'Amber' ? (
                            <Badge className="bg-amber-500/10 text-amber-600 hover:bg-amber-500/20 shadow-none"><Minus className="h-3 w-3 mr-1" /> Moderate</Badge>
                          ) : (
                            <Badge className="bg-red-500/10 text-red-600 hover:bg-red-500/20 shadow-none"><TrendingUp className="h-3 w-3 mr-1" /> Slow</Badge>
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
    </div>
  );
}
