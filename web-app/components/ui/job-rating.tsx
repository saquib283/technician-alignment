'use client';

import { useState } from 'react';
import { submitRatingAction } from '@/actions/jobs';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Star, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';

export function JobRating({ jobId }: { jobId: string }) {
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const router = useRouter();
  const tToast = useTranslations('Toasts');

  const handleSubmit = async () => {
    if (rating === 0) {
      toast.error(tToast('ratingRequired'));
      return;
    }

    setIsSubmitting(true);
    const res = await submitRatingAction(jobId, rating, comment);
    
    if (res.success) {
      toast.success(tToast('ratingSuccess'));
      router.refresh();
    } else {
      toast.error(tToast('ratingFailed'));
    }
    setIsSubmitting(false);
  };

  return (
    <div className="bg-white rounded-2xl border border-yellow-200 shadow-sm p-6 mb-8 relative overflow-hidden">
      <div className="absolute top-0 start-0 w-full h-1 bg-yellow-400" />
      <h3 className="text-sm font-bold text-slate-900 mb-2">Rate Technician&apos;s Work</h3>
      <p className="text-xs text-slate-500 mb-4">The job is completed. Please provide your feedback to finalize.</p>
      
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-2">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              type="button"
              className="focus:outline-none transition-transform hover:scale-110"
              onMouseEnter={() => setHoverRating(star)}
              onMouseLeave={() => setHoverRating(0)}
              onClick={() => setRating(star)}
            >
              <Star
                size={32}
                className={
                  star <= (hoverRating || rating)
                    ? 'fill-yellow-400 text-yellow-400'
                    : 'text-slate-200'
                }
              />
            </button>
          ))}
          <span className="ms-2 text-sm font-bold text-slate-700">
            {rating > 0 ? `${rating} out of 5` : 'Select a rating'}
          </span>
        </div>

        <Textarea
          placeholder="Leave a comment (optional)..."
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          className="min-h-[80px] text-sm rounded-xl border-slate-200"
        />

        <div className="flex justify-end mt-2">
          <Button
            onClick={handleSubmit}
            disabled={isSubmitting || rating === 0}
            className="bg-yellow-500 hover:bg-yellow-600 text-white font-bold px-6 py-2 rounded-xl shadow-sm"
          >
            {isSubmitting && <Loader2 className="me-2 h-4 w-4 animate-spin" />}
            Submit Feedback
          </Button>
        </div>
      </div>
    </div>
  );
}
