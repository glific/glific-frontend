import { useTranslation } from 'react-i18next';
import { BetaTag } from 'components/UI/BetaTag/BetaTag';
import type { resources } from 'i18n/config';
import styles from './TabBar.module.css';

type TranslationKey = keyof (typeof resources)['en']['translation'];

export type TabKey = 'persona' | 'knowledgeBase' | 'guardrails' | 'evaluation' | 'monitor' | 'tryItOut';

export const TABS: { key: TabKey; label: TranslationKey }[] = [
  { key: 'persona', label: 'Model & Prompt' },
  { key: 'knowledgeBase', label: 'Knowledge Base' },
  { key: 'guardrails', label: 'Guardrails' },
  { key: 'evaluation', label: 'Golden Q&A Evaluation' },
  { key: 'monitor', label: 'Conversation Monitor' },
  { key: 'tryItOut', label: 'Try It Out' },
];

export interface TabBarProps {
  activeTab: TabKey;
  onChange: (tab: TabKey) => void;
  dirtyTabs?: Partial<Record<TabKey, boolean>>;
  runningTabs?: Partial<Record<TabKey, boolean>>;
  newTabs?: Partial<Record<TabKey, boolean>>;
}

export const TabBar = ({ activeTab, onChange, dirtyTabs = {}, runningTabs = {}, newTabs = {} }: TabBarProps) => {
  const { t } = useTranslation();

  return (
    <div className={styles.Tabs} role="tablist">
      {TABS.map((tab) => (
        <button
          type="button"
          role="tab"
          key={tab.key}
          aria-selected={activeTab === tab.key}
          className={`${styles.Tab} ${activeTab === tab.key ? styles.ActiveTab : ''}`}
          onClick={() => onChange(tab.key)}
          data-testid={`tab-${tab.key}`}
        >
          {t(tab.label)}
          {newTabs[tab.key] && <BetaTag label={t('New')} className={styles.NewTag} />}
          {dirtyTabs[tab.key] && (
            <span
              className={styles.TabDirtyDot}
              aria-label={t('This tab has unsaved changes')}
              data-testid={`tabDirtyDot-${tab.key}`}
            />
          )}
          {runningTabs[tab.key] && (
            <span
              className={styles.TabRunningDot}
              aria-label={t('An evaluation is running')}
              data-testid={`tabRunningDot-${tab.key}`}
            />
          )}
        </button>
      ))}
    </div>
  );
};
