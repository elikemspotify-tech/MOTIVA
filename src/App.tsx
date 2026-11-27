import { useCallback, useEffect, useState } from 'react';
import { MotionConfig } from 'motion/react';
import { Layout } from './components/Layout';
import { PageTransition } from './components/MotionPrimitives';
import { AuthProvider } from './context/AuthContext';
import { CreativeDNAPage } from './pages/CreativeDNAPage';
import { DiscoverPage } from './pages/DiscoverPage';
import { EditorialDeskPage } from './pages/EditorialDeskPage';
import { EditorialInfoPage } from './pages/EditorialInfoPage';
import { HomePage } from './pages/HomePage';
import { MySpacePage } from './pages/MySpacePage';
import { OpportunityDetailPage } from './pages/OpportunityDetailPage';
import { PlaygroundPage } from './pages/PlaygroundPage';
import { ProfilePage } from './pages/ProfilePage';
import { RadarPage } from './pages/RadarPage';
import { SubmitOpportunityPage } from './pages/SubmitOpportunityPage';

function MotivaRouter() {
  const [fullPath, setFullPath] = useState(
    () => window.location.pathname + window.location.search
  );

  useEffect(() => {
    const onPopState = () => {
      setFullPath(window.location.pathname + window.location.search);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((nextPath: string) => {
    if (nextPath !== window.location.pathname + window.location.search) {
      window.history.pushState({}, '', nextPath);
      setFullPath(nextPath);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const [pathname, search = ''] = fullPath.split('?');

  const renderView = () => {
    if (pathname === '/' || pathname === '') {
      return <HomePage onNavigate={navigate} />;
    }
    if (pathname === '/discover') {
      return <DiscoverPage initialQueryString={search} onNavigate={navigate} />;
    }
    if (pathname.startsWith('/opportunities/')) {
      const id = decodeURIComponent(pathname.slice('/opportunities/'.length));
      return <OpportunityDetailPage opportunityId={id} onNavigate={navigate} />;
    }
    if (pathname === '/radar') {
      return <RadarPage onNavigate={navigate} />;
    }
    if (pathname === '/playground') {
      return <PlaygroundPage />;
    }
    if (pathname === '/dna') {
      return <CreativeDNAPage onNavigate={navigate} />;
    }
    if (pathname === '/profile') {
      return <ProfilePage onNavigate={navigate} />;
    }
    if (pathname === '/my-space') {
      return <MySpacePage onNavigate={navigate} />;
    }
    if (pathname === '/submit') {
      return <SubmitOpportunityPage onNavigate={navigate} />;
    }
    if (pathname.startsWith('/admin')) {
      return <EditorialDeskPage currentPath={pathname} onNavigate={navigate} />;
    }
    if (pathname === '/about') {
      return <EditorialInfoPage page="about" onNavigate={navigate} />;
    }
    if (pathname === '/how-it-works') {
      return <EditorialInfoPage page="how-it-works" onNavigate={navigate} />;
    }
    if (pathname === '/contact') {
      return <EditorialInfoPage page="contact" onNavigate={navigate} />;
    }
    if (pathname === '/privacy') {
      return <EditorialInfoPage page="privacy" onNavigate={navigate} />;
    }
    if (pathname === '/terms') {
      return <EditorialInfoPage page="terms" onNavigate={navigate} />;
    }
    return <HomePage onNavigate={navigate} />;
  };

  const routeKey = pathname.startsWith('/admin') ? '/admin' : pathname || '/';

  return (
    <Layout currentPath={pathname} onNavigate={navigate}>
      <PageTransition routeKey={routeKey}>{renderView()}</PageTransition>
    </Layout>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <MotivaRouter />
      </AuthProvider>
    </MotionConfig>
  );
}
