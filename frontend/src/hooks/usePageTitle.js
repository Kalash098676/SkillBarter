import { useEffect } from 'react';

// The name in the browser tab. Without a name it is the landing page title.
export function usePageTitle(name) {
  useEffect(() => {
    document.title = name ? `${name} | SkillCircle` : 'SkillCircle: teach what you know, learn what you don’t';
  }, [name]);
}
