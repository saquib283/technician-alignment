'use client';

import { Loader2, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle, DialogHeader, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useTranslations } from 'next-intl';
import { motion } from 'framer-motion';

interface RatingDialogProps {
  ratingJobId: string | null;
  setRatingJobId: (id: string | null) => void;
  ratingValue: number;
  setRatingValue: (val: number) => void;
  ratingComment: string;
  setRatingComment: (val: string) => void;
  submitRatingMutation: any;
}

export function RatingDialog({
  ratingJobId,
  setRatingJobId,
  ratingValue,
  setRatingValue,
  ratingComment,
  setRatingComment,
  submitRatingMutation,
}: RatingDialogProps) {
  const t = useTranslations('JobsBoard');

  return (
    <Dialog open={!!ratingJobId} onOpenChange={(open) => !open && setRatingJobId(null)}>
      <DialogContent className="sm:max-w-[425px] rounded-2xl border-0 shadow-2xl bg-white p-6 gap-0">
        <DialogHeader className="pb-4">
          <DialogTitle className="text-xl font-bold text-slate-900">{t('rateServiceJob')}</DialogTitle>
          <DialogDescription className="text-slate-500 font-medium text-sm mt-1.5">
            Please rate the work completed by the external vendor.
          </DialogDescription>
        </DialogHeader>
        
        <div className="py-6 space-y-6">
          <div className="flex justify-center gap-2.5">
            {[1, 2, 3, 4, 5].map((star) => (
              <motion.button
                key={star}
                type="button"
                whileHover={{ scale: 1.15, rotate: 5 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setRatingValue(star)}
                className={`p-1 transition-colors cursor-pointer rounded-full focus:outline-none focus:ring-2 focus:ring-brand-500/20 ${
                  ratingValue >= star ? 'text-yellow-400' : 'text-slate-200 hover:text-yellow-300'
                }`}
              >
                <Star size={36} fill={ratingValue >= star ? 'currentColor' : 'transparent'} strokeWidth={2} />
              </motion.button>
            ))}
          </div>
          
          {ratingValue > 0 && (
            <motion.p 
              key={ratingValue}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center text-sm font-bold text-brand-600 bg-brand-50/50 py-1.5 px-4 rounded-full border border-brand-100/50 w-fit mx-auto"
            >
              {ratingValue === 1 ? t('poor') : 
               ratingValue === 2 ? t('fair') : 
               ratingValue === 3 ? t('good') : 
               ratingValue === 4 ? t('veryGood') : 
               t('excellent')}
            </motion.p>
          )}
          
          <div className="grid gap-2">
            <Label htmlFor="ratingComment" className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              {t('commentsOptional')}
            </Label>
            <Textarea 
              id="ratingComment" 
              value={ratingComment}
              onChange={e => setRatingComment(e.target.value)}
              placeholder={t('feedbackPlaceholder')} 
              className="resize-none rounded-xl border-slate-200 focus:ring-2 focus:ring-brand-500/10 focus:border-brand-500 transition-all font-medium text-sm p-3 placeholder:text-slate-400"
              rows={3}
            />
          </div>
        </div>
        
        <DialogFooter className="pt-4 border-t border-slate-100 flex gap-2">
          <Button 
            variant="outline" 
            onClick={() => setRatingJobId(null)} 
            disabled={submitRatingMutation.isPending}
            className="rounded-xl border-slate-200 text-slate-700 font-semibold cursor-pointer h-10 px-5 active:scale-[0.98]"
          >
            {t('cancel')}
          </Button>
          <Button 
            onClick={() => submitRatingMutation.mutate()} 
            disabled={ratingValue === 0 || submitRatingMutation.isPending} 
            className="bg-brand-600 hover:bg-brand-700 text-white font-semibold rounded-xl h-10 px-5 active:scale-[0.98] cursor-pointer shadow-sm shadow-brand-500/10"
          >
            {submitRatingMutation.isPending && <Loader2 className="w-4 h-4 animate-spin me-2" />}
            {t('submitRating')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
