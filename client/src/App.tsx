import { lazy, Suspense } from "react";
import { Route, Switch } from "wouter";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { MasarProvider } from "@/contexts/MasarContext";
import AdminGate from "./components/masar/AdminGate";

const NotFound = lazy(() => import("@/pages/NotFound"));
const Home = lazy(() => import("@/pages/Home"));
const Training = lazy(() => import("@/pages/Training"));
const Quiz = lazy(() => import("@/pages/Quiz"));
const Results = lazy(() => import("@/pages/Results"));
const Rooms = lazy(() => import("@/pages/Rooms"));
const Assistant = lazy(() => import("@/pages/Assistant"));
const Auth = lazy(() => import("@/pages/Auth"));
const Feedback = lazy(() => import("@/pages/Feedback"));
const TeacherDashboard = lazy(() => import("@/pages/TeacherDashboard"));
const AdminDashboard = lazy(() => import("@/pages/AdminDashboard"));
const DigitalSkills = lazy(() => import("@/pages/DigitalSkills"));

function Router() {
  return (
    <Suspense
      fallback={
        <div className="app-loading" role="status" aria-live="polite">
          <img src="/masar-logo.svg" alt="" width="72" height="72" />
          <span>جارٍ تهيئة صفحة مسار…</span>
          <span className="app-loading-dots" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
        </div>
      }
    >
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/training" component={Training} />
        <Route path="/quiz" component={Quiz} />
        <Route path="/results" component={Results} />
        <Route path="/rooms" component={Rooms} />
        <Route path="/assistant" component={Assistant} />
        <Route path="/login" component={Auth} />
        <Route path="/feedback" component={Feedback} />
        <Route path="/teacher" component={TeacherDashboard} />
        <Route path="/admin">
          <AdminGate>
            <AdminDashboard />
          </AdminGate>
        </Route>
        <Route path="/digital-skills" component={DigitalSkills} />
        <Route path="/digital-skills/:view" component={DigitalSkills} />
        <Route path="/404" component={NotFound} />
        <Route component={NotFound} />
      </Switch>
    </Suspense>
  );
}

export default function App() {
  return (
    <ThemeProvider defaultTheme="light" switchable>
      <MasarProvider>
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </MasarProvider>
    </ThemeProvider>
  );
}
