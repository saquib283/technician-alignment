"use client"

import * as React from "react"
import { format } from "date-fns"
import { Calendar as CalendarIcon, Clock } from "lucide-react"

import { cn } from "@/lib/utils"
import { buttonVariants } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

import { Locale } from "date-fns"

interface DateTimePickerProps {
  date?: Date
  setDate: (date?: Date) => void
  placeholder?: string
  timeLabel?: string
  className?: string
  locale?: Locale
}

export function DateTimePicker({
  date,
  setDate,
  placeholder = "Select date & time",
  timeLabel = "Time",
  className,
  locale,
}: DateTimePickerProps) {
  const [selectedDate, setSelectedDate] = React.useState<Date | undefined>(date)
  
  React.useEffect(() => {
     
    setSelectedDate(date)
  }, [date])

  const handleDateSelect = (newDate: Date | undefined) => {
    if (newDate) {
      if (selectedDate) {
        // preserve time
        newDate.setHours(selectedDate.getHours())
        newDate.setMinutes(selectedDate.getMinutes())
      } else {
        // default time
        newDate.setHours(12)
        newDate.setMinutes(0)
      }
    }
    setSelectedDate(newDate)
    setDate(newDate)
  }

  const handleTimeChange = (type: "hour" | "minute" | "ampm", value: string) => {
    const newDate = selectedDate ? new Date(selectedDate) : new Date()
    
    // If setting time before date, normalize to today at 12:00 PM if previously undefined
    if (!selectedDate) {
      newDate.setHours(12)
      newDate.setMinutes(0)
      newDate.setSeconds(0)
    }

    let hours = newDate.getHours()
    let minutes = newDate.getMinutes()
    const isPM = hours >= 12

    if (type === "hour") {
      const parsedHour = parseInt(value, 10)
      if (isPM) {
        hours = parsedHour === 12 ? 12 : parsedHour + 12
      } else {
        hours = parsedHour === 12 ? 0 : parsedHour
      }
    } else if (type === "minute") {
      minutes = parseInt(value, 10)
    } else if (type === "ampm") {
      if (value === "PM" && hours < 12) {
        hours += 12
      } else if (value === "AM" && hours >= 12) {
        hours -= 12
      }
    }

    newDate.setHours(hours)
    newDate.setMinutes(minutes)
    
    setSelectedDate(newDate)
    setDate(newDate)
  }

  const currentHour = selectedDate ? (selectedDate.getHours() % 12 || 12).toString() : "12"
  const currentMinute = selectedDate ? selectedDate.getMinutes().toString().padStart(2, "0") : "00"
  const currentAmPm = selectedDate && selectedDate.getHours() >= 12 ? "PM" : "AM"

  return (
    <Popover>
      <PopoverTrigger
        className={cn(
          buttonVariants({ variant: "outline" }),
          "w-full justify-start text-start font-normal bg-slate-50/50 h-11 rounded-md border-slate-200 shadow-sm focus:bg-white focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all text-base",
          !selectedDate && "text-slate-500",
          className
        )}
      >
        <CalendarIcon className="me-3 h-4 w-4 text-slate-400" />
        {selectedDate ? format(selectedDate, "MMM d, yyyy h:mm a", { locale }) : <span>{placeholder}</span>}
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0 rounded-lg border-slate-100 shadow-xl" align="start">
        <Calendar
          mode="single"
          selected={selectedDate}
          onSelect={handleDateSelect}
          locale={locale}
          className="p-3"
        />
        <div className="p-4 border-t border-slate-100 bg-slate-50/80 rounded-b-lg">
          <Label className="text-xs font-semibold text-slate-600 flex items-center gap-1.5 uppercase tracking-wide mb-3">
            <Clock className="w-3.5 h-3.5" />
            {timeLabel}
          </Label>
          <div className="flex items-center gap-2">
            <Select value={currentHour || ''} onValueChange={(val) => handleTimeChange("hour", val || '')}>
              <SelectTrigger className="h-9 w-[70px] bg-white border-slate-200 focus:ring-brand-500">
                <SelectValue placeholder="Hr" />
              </SelectTrigger>
              <SelectContent>
                {Array.from({ length: 12 }, (_, i) => i + 1).map((h) => (
                  <SelectItem key={h} value={h.toString()}>
                    {h.toString().padStart(2, "0")}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <span className="text-slate-400 font-bold">:</span>

            <Select value={currentMinute || ''} onValueChange={(val) => handleTimeChange("minute", val || '')}>
              <SelectTrigger className="h-9 w-[70px] bg-white border-slate-200 focus:ring-brand-500">
                <SelectValue placeholder="Min" />
              </SelectTrigger>
              <SelectContent>
                {Array.from({ length: 12 }, (_, i) => (i * 5).toString().padStart(2, "0")).map((m) => (
                  <SelectItem key={m} value={m}>
                    {m}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={currentAmPm} onValueChange={(val) => handleTimeChange("ampm", val || '')}>
              <SelectTrigger className="h-9 w-[75px] bg-white border-slate-200 focus:ring-brand-500">
                <SelectValue placeholder="AM/PM" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="AM">AM</SelectItem>
                <SelectItem value="PM">PM</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  )
}
