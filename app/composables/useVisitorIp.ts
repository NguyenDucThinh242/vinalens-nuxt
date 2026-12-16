export const useVisitorIp = () => {
  const visitorId = useState<string>('vinalens_visitor_id', () => '');
  const ipLabel = useState<string>('vinalens_visitor_ip_label', () => '');
  const isResolved = useState<boolean>('vinalens_visitor_resolved', () => false);

  const ensureVisitor = async () => {
    if (isResolved.value && visitorId.value) return;
    if (import.meta.client) {
      const cachedId = localStorage.getItem('vinalens-visitor-id');
      const cachedIp = localStorage.getItem('vinalens-visitor-ip');
      if (cachedId) {
        visitorId.value = cachedId;
        ipLabel.value = cachedIp || 'Guest';
      }
      try {
        const res = await $fetch<{ visitorId: string; ipLabel: string }>('/api/visitor');
        if (res?.visitorId) {
          visitorId.value = res.visitorId;
          ipLabel.value = res.ipLabel;
          localStorage.setItem('vinalens-visitor-id', res.visitorId);
          localStorage.setItem('vinalens-visitor-ip', res.ipLabel);
        }
      } catch {
        if (!visitorId.value) {
          const fallback = 'ip-local-' + Math.random().toString(36).slice(2, 10);
          visitorId.value = fallback;
          ipLabel.value = 'Guest';
          try {
            localStorage.setItem('vinalens-visitor-id', fallback);
            localStorage.setItem('vinalens-visitor-ip', 'Guest');
          } catch {}
        }
      } finally {
        isResolved.value = true;
      }
    }
  };

  if (import.meta.client && !isResolved.value) {
    ensureVisitor();
  }

  return {
    visitorId,
    ipLabel,
    ensureVisitor,
  };
};
