import { SlideArt } from './wrappedSlides';
import { Bars } from './art/Bars';
import { Bubbles } from './art/Bubbles';
import { Calendar } from './art/Calendar';
import { Path } from './art/Path';
import { People } from './art/People';
import { Shapes } from './art/Shapes';
import { Signal } from './art/Signal';
import { Star } from './art/Star';

export const WrappedArt = ({ art }: { art: SlideArt }) => {
  switch (art) {
    case 'bubbles':
      return <Bubbles />;
    case 'people':
      return <People />;
    case 'path':
      return <Path />;
    case 'megaphone':
      return <Signal />;
    case 'calendar':
      return <Calendar />;
    case 'trophy':
      return <Star />;
    case 'podium':
      return <Bars />;
    default:
      return <Shapes />;
  }
};

export default WrappedArt;
