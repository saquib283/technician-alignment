"use client";

import React from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Ticket } from "lucide-react";

interface TicketInfoModalProps {
  ticketId: string | number;
  ticketData: any;
}

export function TicketInfoModal({ ticketId, ticketData }: TicketInfoModalProps) {
  const data = ticketData || {};
  
  return (
    <Dialog>
      <DialogTrigger className="bg-white rounded-lg border border-slate-300 shadow-sm p-5 hover:border-slate-400 transition-colors flex flex-col justify-between cursor-pointer hover:bg-slate-50 text-left w-full h-full min-h-[140px]">
        <div>
          <div className="flex items-center gap-2 mb-3">
            <Ticket size={16} className="text-slate-500" />
            <h3 className="text-[11px] font-semibold font-heading text-slate-500 uppercase tracking-wider">Ticket Reference</h3>
          </div>
          <p className="font-semibold text-brand-700 text-base leading-tight hover:underline" title="External Ticket">
            #{ticketId}
          </p>
        </div>
        <div className="mt-2">
          <p className="text-xs text-slate-600 line-clamp-2" title={data?.subject || 'Imported Support Ticket'}>
            {data?.subject || 'Imported Support Ticket'}
          </p>
        </div>
      </DialogTrigger>
      
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <Ticket className="h-5 w-5 text-brand-600" />
            Ticket #{ticketId}
          </DialogTitle>
          <DialogDescription>
            {data.created_at ? `Created on ${new Date(data.created_at).toLocaleString()}` : 'External support ticket details'}
          </DialogDescription>
        </DialogHeader>
        
        <div className="mt-4 space-y-4">
          <div className="space-y-1">
            <h4 className="text-sm font-semibold text-slate-900">Subject</h4>
            <p className="text-sm text-slate-700">{data.title || 'N/A'}</p>
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <h4 className="text-sm font-semibold text-slate-900">Status</h4>
              <p className="text-sm text-slate-700">{data.status || 'N/A'}</p>
            </div>
            <div className="space-y-1">
              <h4 className="text-sm font-semibold text-slate-900">Priority</h4>
              <p className="text-sm text-slate-700">{data.priority || 'N/A'}</p>
            </div>
          </div>

          <div className="space-y-1">
            <h4 className="text-sm font-semibold text-slate-900">Description</h4>
            {data.content ? (
              <div 
                className="text-sm text-slate-700 prose prose-sm max-w-none prose-p:my-1 prose-a:text-brand-600 border border-slate-100 rounded-md p-3 bg-slate-50 overflow-y-auto max-h-60"
                dangerouslySetInnerHTML={{ __html: data.content }}
              />
            ) : (
              <p className="text-sm text-slate-500 italic">No description provided.</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4 pt-2 border-t border-slate-100">
            <div className="space-y-1">
              <h4 className="text-sm font-semibold text-slate-900">Requester</h4>
              <p className="text-sm text-slate-700">{data.customer?.name || data.customer?.email || 'N/A'}</p>
            </div>
            <div className="space-y-1">
              <h4 className="text-sm font-semibold text-slate-900">Created At</h4>
              <p className="text-sm text-slate-700">
                {data.created_at ? new Date(data.created_at).toLocaleString() : 'N/A'}
              </p>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
