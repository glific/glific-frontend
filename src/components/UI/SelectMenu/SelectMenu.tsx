import { Menu, MenuItem } from '@mui/material';
import { ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './SelectMenu.module.css';

export interface SelectMenuOption {
  id: string;
  label: ReactNode;
  description?: ReactNode;
  startAdornment?: ReactNode;
  endAdornment?: ReactNode;
  disabled?: boolean;
  testId?: string;
  group?: string;
}

// describes the heading for options whose `group` matches `id`; groups without one get a plain heading
export interface SelectMenuGroup {
  id: string;
  label: ReactNode;
  icon?: ReactNode;
  subtitle?: ReactNode;
  collapsible?: boolean;
  defaultCollapsed?: boolean;
}

export interface SelectMenuProps {
  trigger: ReactNode;
  options: SelectMenuOption[];
  groups?: SelectMenuGroup[];
  onSelect: (option: SelectMenuOption) => void;
  selectedId?: string | null;
  header?: ReactNode;
  footer?: ReactNode;
  triggerClassName?: string;
  paperClassName?: string;
  optionClassName?: string;
  disabled?: boolean;
  align?: 'left' | 'right';
  matchTriggerWidth?: boolean;
  testId?: string;
}

export const SelectMenu = ({
  trigger,
  options,
  groups = [],
  onSelect,
  selectedId = null,
  header,
  footer,
  triggerClassName,
  paperClassName,
  optionClassName,
  disabled = false,
  align = 'left',
  matchTriggerWidth = false,
  testId = 'selectMenu',
}: SelectMenuProps) => {
  const { t } = useTranslation();
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const open = Boolean(anchorEl);

  const isCollapsed = (group: SelectMenuGroup) =>
    Boolean(group.collapsible && (collapsedGroups[group.id] ?? group.defaultCollapsed));

  const toggleGroup = (group: SelectMenuGroup) =>
    setCollapsedGroups((current) => ({ ...current, [group.id]: !isCollapsed(group) }));

  const handleSelect = (option: SelectMenuOption) => {
    // MUI only blocks disabled items via pointer-events, so guard here too
    if (option.disabled) return;
    onSelect(option);
    setAnchorEl(null);
  };

  const groupHeading = (name: string, group?: SelectMenuGroup) => {
    if (!group) {
      return (
        <li key={`group-${name}`} className={styles.GroupHeading} role="presentation" data-testid={`group-${name}`}>
          {name}
        </li>
      );
    }

    const collapsed = isCollapsed(group);
    const content = (
      <>
        <span className={styles.GroupTitleRow}>
          {group.icon && (
            <span className={styles.GroupIcon} aria-hidden="true">
              {group.icon}
            </span>
          )}
          <span className={styles.GroupTitle}>{group.label}</span>
          {group.collapsible && (
            <span className={styles.GroupToggle} data-testid={`groupToggle-${group.id}`}>
              {collapsed ? t('Show') : t('Hide')}
            </span>
          )}
        </span>
        {group.subtitle && <span className={styles.GroupSubtitle}>{group.subtitle}</span>}
      </>
    );

    if (!group.collapsible) {
      return (
        <li key={`group-${group.id}`} className={styles.Group} role="presentation" data-testid={`group-${group.id}`}>
          {content}
        </li>
      );
    }

    // a menu item rather than a button inside a heading, so arrow keys reach it like any other row
    return (
      <MenuItem
        key={`group-${group.id}`}
        className={`${styles.Group} ${styles.GroupCollapsible}`}
        aria-expanded={!collapsed}
        onClick={() => toggleGroup(group)}
        data-testid={`group-${group.id}`}
      >
        {content}
      </MenuItem>
    );
  };

  // a group's options are pulled together at its first one, so a group never gets a second heading
  const orderedOptions = options.flatMap((option, index) => {
    if (!option.group) return [option];
    const firstOfGroup = options.findIndex((candidate) => candidate.group === option.group) === index;
    return firstOfGroup ? options.filter((candidate) => candidate.group === option.group) : [];
  });

  const items: ReactNode[] = [];
  orderedOptions.forEach((option, index) => {
    const group = groups.find((candidate) => candidate.id === option.group);
    if (option.group && option.group !== orderedOptions[index - 1]?.group) {
      items.push(groupHeading(option.group, group));
    }
    if (group && isCollapsed(group)) return;

    items.push(
      <MenuItem
        key={option.id}
        selected={option.id === selectedId}
        disabled={option.disabled}
        onClick={() => handleSelect(option)}
        className={`${styles.Option} ${optionClassName ?? ''}`}
        data-testid={option.testId}
      >
        {option.startAdornment}
        <span className={styles.OptionText}>
          <span className={styles.OptionLabelRow}>
            {option.label}
            {option.endAdornment}
          </span>
          {option.description && <span className={styles.OptionDescription}>{option.description}</span>}
        </span>
      </MenuItem>
    );
  });

  return (
    <>
      <button
        type="button"
        className={`${styles.Trigger} ${triggerClassName ?? ''}`}
        onClick={(event) => setAnchorEl(event.currentTarget)}
        disabled={disabled}
        aria-haspopup="menu"
        aria-expanded={open}
        data-testid={testId}
      >
        {trigger}
      </button>

      <Menu
        anchorEl={anchorEl}
        open={open}
        onClose={() => setAnchorEl(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: align === 'left' ? 'left' : 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: align === 'left' ? 'left' : 'right' }}
        slotProps={{
          paper: {
            className: `${styles.Paper} ${paperClassName ?? ''}`,
            style: matchTriggerWidth && anchorEl ? { width: anchorEl.offsetWidth } : undefined,
          },
        }}
        data-testid={`${testId}-menu`}
      >
        {header && <div className={styles.Header}>{header}</div>}

        {items}

        {footer && <div className={styles.Footer}>{footer}</div>}
      </Menu>
    </>
  );
};

export default SelectMenu;
