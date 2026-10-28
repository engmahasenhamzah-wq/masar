import { lazy, Suspense } from "react";
import { Route, Switch } from "wouter";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { MasarProvider } from "@/contexts/MasarContext";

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

function Router() {
  return (
    <Suspense
      fallback={
        <div className="app-loading" role="status" aria-live="polite">
          جارٍ تحميل صفحة مسار…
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
        <Route path="/admin" component={AdminDashboard} />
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
