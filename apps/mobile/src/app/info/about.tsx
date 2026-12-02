import { strings } from '@/strings';
import { InfoScreen, StubNote } from '@/ui/info';

/** О Student Agency — заглушка: текст, факты и реквизиты даёт команда. */
export default function AboutScreen() {
  return (
    <InfoScreen title={strings.about.title}>
      <StubNote />
    </InfoScreen>
  );
}
