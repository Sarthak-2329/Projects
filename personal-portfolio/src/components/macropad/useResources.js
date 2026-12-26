import { useEffect } from 'react';

// R3F owns the declarative meshes. Shared maps and geometry passed as props
// have a separate lifetime, ending when their owner unmounts.
export function useResources(resources) {
  useEffect(() => () => {
    for (const item of Object.values(resources)) item.dispose();
  }, [resources]);
}
