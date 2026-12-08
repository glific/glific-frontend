import { SvgIconComponent } from '@mui/icons-material';
import CalendarMonthRounded from '@mui/icons-material/CalendarMonthRounded';
import CampaignRounded from '@mui/icons-material/CampaignRounded';
import CelebrationRounded from '@mui/icons-material/CelebrationRounded';
import EmojiEventsRounded from '@mui/icons-material/EmojiEventsRounded';
import ForumRounded from '@mui/icons-material/ForumRounded';
import GroupsRounded from '@mui/icons-material/GroupsRounded';
import LeaderboardRounded from '@mui/icons-material/LeaderboardRounded';
import TimelineRounded from '@mui/icons-material/TimelineRounded';
import { SlideArt } from './wrappedSlides';
import styles from './Wrapped.module.css';

const icons: Record<SlideArt, SvgIconComponent> = {
  confetti: CelebrationRounded,
  bubbles: ForumRounded,
  people: GroupsRounded,
  path: TimelineRounded,
  megaphone: CampaignRounded,
  calendar: CalendarMonthRounded,
  trophy: EmojiEventsRounded,
  podium: LeaderboardRounded,
};

export const WrappedArt = ({ art }: { art: SlideArt }) => {
  const Icon = icons[art];
  return <Icon className={`${styles.ArtIcon} ${styles.PopIn}`} aria-hidden="true" data-testid={`art-${art}`} />;
};

export default WrappedArt;
