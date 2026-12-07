'use client';

import { useEffect } from 'react';
import { useLocale, type Locale } from './LocaleProvider';
import { translateText, type Dict, type Lang } from '@/lib/i18n/translate';

/**
 * Traduce tot site-ul când vizitatorul alege EN sau IT din selectorul de limbă.
 * Conținutul rămâne scris în română (limba implicită, cea din HTML-ul indexat);
 * în browser, textele vizibile, etichetele de accesibilitate (aria-label, alt, title, placeholder)
 * și titlul filei se înlocuiesc cu traducerea din dicționar, înainte de următoarea afișare pe ecran.
 * Alegerea RO readuce exact textele originale. Datele trimise în comenzi, metadatele pentru motoarele
 * de căutare și JSON-LD rămân în română.
 */
const LOADERS: Record<Lang, () => Promise<{ default: Dict }>> = {
  en: () => import('@/lib/i18n/en.json'),
  it: () => import('@/lib/i18n/it.json'),
};

const ATTRS = ['aria-label', 'alt', 'title', 'placeholder'] as const;
const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'TEXTAREA', 'CODE', 'PRE']);
/* atributele (ex. placeholder) se traduc și la TEXTAREA; doar conținutul scris de vizitator nu se atinge */
const SKIP_ATTR_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE']);

type Rec = { o: string; t: string };

function skippable(el: Element | null, attr = false): boolean {
  return !el || (attr ? SKIP_ATTR_TAGS : SKIP_TAGS).has(el.tagName) || !!el.closest('[translate="no"]');
}

function applyLanguage(dict: Dict, lang: Lang) {
  const texts = new WeakMap<Text, Rec>();
  const attrs = new WeakMap<Element, Map<string, Rec>>();
  const touched = new Set<WeakRef<Node>>();
  let title: Rec | null = null;

  const doText = (node: Text) => {
    const cur = node.nodeValue ?? '';
    const rec = texts.get(node);
    if (rec && cur === rec.t) return;
    if (skippable(node.parentElement)) return;
    const out = translateText(cur, dict, lang);
    if (out === null) {
      if (rec) texts.delete(node);
      return;
    }
    texts.set(node, { o: cur, t: out });
    touched.add(new WeakRef(node));
    node.nodeValue = out;
  };

  const doAttr = (el: Element, name: string) => {
    const cur = el.getAttribute(name);
    if (cur === null) return;
    let map = attrs.get(el);
    const rec = map?.get(name);
    if (rec && cur === rec.t) return;
    if (skippable(el, true)) return;
    const out = translateText(cur, dict, lang);
    if (out === null) {
      map?.delete(name);
      return;
    }
    if (!map) attrs.set(el, (map = new Map()));
    map.set(name, { o: cur, t: out });
    touched.add(new WeakRef(el));
    el.setAttribute(name, out);
  };

  const doTitle = () => {
    const cur = document.title;
    if (title && cur === title.t) return;
    const out = translateText(cur, dict, lang);
    if (out === null) {
      title = null;
      return;
    }
    title = { o: cur, t: out };
    document.title = out;
  };

  const doTree = (root: Node) => {
    if (root.nodeType === Node.TEXT_NODE) return doText(root as Text);
    if (root.nodeType !== Node.ELEMENT_NODE) return;
    const el = root as Element;
    if (skippable(el)) return;
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    const visit = (e: Element) => ATTRS.forEach((a) => e.hasAttribute(a) && doAttr(e, a));
    visit(el);
    let n: Node | null;
    while ((n = walker.nextNode())) {
      if (n.nodeType === Node.TEXT_NODE) doText(n as Text);
      else if (!SKIP_ATTR_TAGS.has((n as Element).tagName)) visit(n as Element);
    }
  };

  const observer = new MutationObserver((records) => {
    for (const r of records) {
      if (r.type === 'characterData') {
        if (r.target.parentElement?.tagName === 'TITLE') doTitle();
        else doText(r.target as Text);
      } else if (r.type === 'attributes') {
        doAttr(r.target as Element, r.attributeName!);
      } else {
        r.addedNodes.forEach((n) => {
          if (r.target.nodeName === 'TITLE' || (n.parentElement && n.parentElement.tagName === 'TITLE')) doTitle();
          else doTree(n);
        });
        if (r.target.nodeName === 'TITLE') doTitle();
      }
    }
  });

  doTree(document.body);
  doTitle();
  document.documentElement.lang = lang;
  observer.observe(document.documentElement, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: [...ATTRS],
  });

  return () => {
    observer.disconnect();
    touched.forEach((ref) => {
      const n = ref.deref();
      if (!n) return;
      if (n.nodeType === Node.TEXT_NODE) {
        const rec = texts.get(n as Text);
        if (rec && (n as Text).nodeValue === rec.t) (n as Text).nodeValue = rec.o;
      } else {
        attrs.get(n as Element)?.forEach((rec, name) => {
          if ((n as Element).getAttribute(name) === rec.t) (n as Element).setAttribute(name, rec.o);
        });
      }
    });
    if (title && document.title === title.t) document.title = title.o;
    document.documentElement.lang = 'ro';
  };
}

export function TranslationLayer() {
  const { locale, ready } = useLocale();

  useEffect(() => {
    if (!ready) return;
    const root = document.documentElement;
    if (locale === 'ro') {
      root.removeAttribute('data-i18n-pending');
      return;
    }
    let cancelled = false;
    let stop: (() => void) | undefined;
    LOADERS[locale as Lang]()
      .then((mod) => {
        if (cancelled) return;
        // textele din HTML-ul inițial sunt deja hidratate: așteptăm un cadru ca React să termine
        requestAnimationFrame(() => {
          if (cancelled) return;
          stop = applyLanguage(mod.default, locale as Lang);
          root.removeAttribute('data-i18n-pending');
        });
      })
      .catch(() => root.removeAttribute('data-i18n-pending'));
    return () => {
      cancelled = true;
      stop?.();
    };
  }, [locale, ready]);

  return null;
}

export type { Locale };
