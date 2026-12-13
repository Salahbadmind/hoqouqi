import { useEffect, useRef } from 'react';
import L from 'leaflet';
import type { ProfessionalProfile } from '@/src/types/domain.ts';
import { ALGERIA_WILAYAS } from '@/src/data/algeria-wilayas.ts';
import { useApp } from '@/src/providers/AppContext.tsx';

interface AlgeriaMapProps {
  professionals: ProfessionalProfile[];
  selectedWilayaCode?: string;
  onSelectProfessional?: (profId: string) => void;
  heightClass?: string;
}

export function AlgeriaMap({
  professionals,
  selectedWilayaCode,
  onSelectProfessional,
  heightClass = 'h-[420px] lg:h-[560px]',
}: AlgeriaMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const { lang, t } = useApp();

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [34.5, 3.0],
      zoom: 6,
      scrollWheelZoom: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    professionals.forEach((pro) => {
      const wilaya = ALGERIA_WILAYAS.find((w) => w.code === pro.wilayaCode);
      const lat = typeof pro.lat === 'number' ? pro.lat : wilaya?.lat;
      const lng = typeof pro.lng === 'number' ? pro.lng : wilaya?.lng;
      if (typeof lat !== 'number' || typeof lng !== 'number') return;

      const color =
        pro.category === 'lawyer'
          ? '#1C1B18'
          : pro.category === 'notary'
          ? '#9A7B38'
          : '#57534E';

      const marker = L.circleMarker([lat, lng], {
        radius: 8,
        fillColor: color,
        color: '#ffffff',
        weight: 2,
        opacity: 1,
        fillOpacity: 0.92,
      });

      const professionLabel = t.professions[pro.category];
      const badgeNote = pro.isDemoExample ? t.common.demoBadge : t.common.verifiedBadge;

      const popupEl = document.createElement('div');
      popupEl.className = 'space-y-1.5 min-w-[200px] text-slate-900';

      const titleEl = document.createElement('div');
      titleEl.className = 'font-semibold text-sm';
      titleEl.textContent = pro.fullName;

      const officeEl = document.createElement('div');
      officeEl.className = 'text-xs text-slate-600';
      officeEl.textContent = `${professionLabel} · ${pro.city}`;

      const noteEl = document.createElement('div');
      noteEl.className = 'text-xs text-[#9A7B38] font-medium';
      noteEl.textContent = badgeNote;

      const btnEl = document.createElement('button');
      btnEl.type = 'button';
      btnEl.className =
        'mt-1 px-2.5 py-1 text-xs font-medium bg-[#1C1B18] text-[#F9F8F5] rounded-none cursor-pointer';
      btnEl.textContent = t.common.viewProfile;
      btnEl.addEventListener('click', () => {
        if (onSelectProfessional) onSelectProfessional(pro.id);
      });

      popupEl.appendChild(titleEl);
      popupEl.appendChild(officeEl);
      popupEl.appendChild(noteEl);
      popupEl.appendChild(btnEl);

      marker.bindPopup(popupEl);
      marker.addTo(group);
    });

    if (selectedWilayaCode) {
      const targetWilaya = ALGERIA_WILAYAS.find((w) => w.code === selectedWilayaCode);
      if (targetWilaya) {
        map.setView([targetWilaya.lat, targetWilaya.lng], 10, { animate: true });
      }
    } else {
      map.setView([34.5, 3.0], 6, { animate: true });
    }
  }, [professionals, selectedWilayaCode, lang, t, onSelectProfessional]);

  return (
    <div
      ref={containerRef}
      className={`w-full rounded-none border border-[rgba(28,27,24,0.18)] dark:border-[rgba(245,243,238,0.2)] overflow-hidden bg-[#F2EFE9] dark:bg-[#24221E] ${heightClass}`}
      aria-label="Algeria legal professionals map"
    />
  );
}
