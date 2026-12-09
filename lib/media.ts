/**
 * Registrul de imagini.
 *
 * `brand`    → imaginea de identitate primită de la client (public/brand). Este o randare 3D
 *              a firmei, NU o fotografie a showroom-ului: nu o folosim ca `image` în schema LocalBusiness.
 * `editorial`/`lookbook` → fotografii proprii Cesarini din /public/produse și /public/editorial. Nu există imagini stock pe site.
 */

export type Media = { src: string; alt: string; credit?: string; focal?: string };

export const unsplashLoader = ({ src, width, quality }: { src: string; width: number; quality?: number }) =>
  `${src}?auto=format&fit=crop&w=${width}&q=${quality ?? 78}`;

const u = (id: string) => `https://images.unsplash.com/${id}`;

export const media = {
  brand: {
    maison: {
      src: '/brand/cesarini-maison-2400.webp',
      alt: 'Emblema Cesarini în aur, cu coroană și lauri, pe un perete de marmură neagră, iluminat cald',
      focal: '49% 42%',
    },
  },
  editorial: {
    /** Secțiunea „De la prima probă până la ultima cusătură” de pe /atelier: fotografia din documentul clientului
     *  (Atelier.DOC, 19.11.2026), găzduită local. Sursă/licență: de confirmat cu clientul. */
    atelierProba: {
      src: '/editorial/atelier-proba.webp',
      alt: 'Mâinile unui croitor așază nasturi pe un catalog cu mostre de stofă pentru costume',
      focal: '50% 22%',
    },
  },
  /** Fotografii proprii Cesarini (din /produse), folosite în lookbook și pe prima pagină. */
  lookbook: {
    ceremonieNegru: { src: '/produse/costum-ceremonie-negru-c05/1.webp', alt: 'Bărbat în smoking negru cu papion, în lumina de toamnă a orașului', focal: '50% 35%' },
    businessBej: { src: '/produse/costum-business-bej-b02/1.webp', alt: 'Bărbat în costum bej, în fața magazinului Cesarini', focal: '50% 35%' },
    businessGriDeschis: { src: '/produse/costum-business-gri-deschis-b05/1.webp', alt: 'Bărbat în costum gri deschis, pe o alee din oraș', focal: '50% 35%' },
    galaAlbCrem: { src: '/produse/costum-ceremonie-alb-crem-c10/1.webp', alt: 'Bărbat în smoking alb-crem cu reverele șal, într-un bar elegant', focal: '50% 32%' },
    pantofiOxford: { src: '/produse/pantofi-oxford-negru-semilucios/1.webp', alt: 'Pantofi Oxford negri semilucioși Cesarini, cu calapod de lemn', focal: '50% 50%' },
    camasaPapion: { src: '/produse/camasa-alba-papion/1.webp', alt: 'Cămașă albă Cesarini pentru papion, Slim Fit', focal: '50% 40%' },
    businessBleu: { src: '/produse/costum-business-bleu-b19/1.webp', alt: 'Bărbat în costum bleu deschis, pe o alee cu verdeață', focal: '50% 35%' },
    ceremonieNegruStrada: { src: '/produse/costum-ceremonie-negru-c03/1.webp', alt: 'Bărbat în costum negru de ceremonie, în fața unei uși cu fier forjat', focal: '50% 35%' },
  },
} as const;
