import { useEffect } from 'react';

const SITE_NAME = 'Asmit Sharma — SOC Analyst';

export function usePageTitle(title?: string) {
  useEffect(() => {
    document.title = title ? `${title} | ${SITE_NAME}` : SITE_NAME;
  }, [title]);
}
