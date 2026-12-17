import { useEffect, useState } from 'react';
import { hasCroatianVoice, onVoicesChanged } from './speech';

// Ima li preglednik hrvatski glas; preglednik glasove učitava naknadno, pa pratimo promjene
export function useCroatianVoice(): boolean {
  const [has, setHas] = useState(hasCroatianVoice);
  useEffect(() => onVoicesChanged(() => setHas(hasCroatianVoice())), []);
  return has;
}
