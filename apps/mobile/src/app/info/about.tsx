import { withPublicShell, PublicAbout } from '@/ui/public-shell';
import { strings } from '@/strings';
import { InfoScreen, StubNote } from '@/ui/info';

/** О Student Agency — заглушка: текст, факты и реквизиты даёт команда. */
function AboutScreen() {
  return (
    <InfoScreen title={strings.about.title}>
      <StubNote />
    </InfoScreen>
  );
}

export default withPublicShell(AboutScreen, PublicAbout);
