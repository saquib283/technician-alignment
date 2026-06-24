import { Image as ImageIcon, Camera } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

interface JobMediaGalleryProps {
  job: any;
}

export async function JobMediaGallery({ job }: JobMediaGalleryProps) {
  const t = await getTranslations('JobDetails');

  return (
    <div className="bg-white rounded-lg border border-slate-300 shadow-sm overflow-hidden flex flex-col">
      <div className="p-5 sm:p-6 border-b border-slate-200 flex items-center justify-between bg-slate-50">
        <h3 className="text-[13px] font-semibold text-slate-800 uppercase tracking-wider flex items-center gap-2 font-heading">
          <ImageIcon size={16} className="text-slate-500"/> {t('mediaGallery')}
        </h3>
        <span className="text-[11px] font-semibold px-2.5 py-1 bg-white rounded-sm text-slate-700 border border-slate-300 shadow-sm">
          {job.mediaAssets?.length || 0} {t('assets')}
        </span>
      </div>
      <div className="p-5 sm:p-6">
        {job.mediaAssets && job.mediaAssets.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {job.mediaAssets.map((asset: any) => (
              <div key={asset.id} className="group relative aspect-square rounded-md overflow-hidden bg-slate-100 border border-slate-300 shadow-sm">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={asset.url} alt="Job media" className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900/90 via-slate-900/40 to-transparent flex flex-col justify-end p-3">
                  <p className="text-white text-[11px] font-semibold capitalize tracking-wider">{asset.type} • {asset.category}</p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12 px-4 bg-slate-50 rounded-md border border-dashed border-slate-300 flex flex-col items-center">
            <Camera size={24} className="text-slate-400 mb-3" />
            <p className="text-slate-500 text-sm font-medium">{t('noMediaUploaded')}</p>
          </div>
        )}
      </div>
    </div>
  );
}
