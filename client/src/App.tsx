import { Route, Switch } from "wouter";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { MasarProvider } from "@/contexts/MasarContext";
import NotFound from "@/pages/NotFound";
import Home from "@/pages/Home";
import Training from "@/pages/Training";
import Quiz from "@/pages/Quiz";
import Results from "@/pages/Results";
import Rooms from "@/pages/Rooms";
import Assistant from "@/pages/Assistant";
import Auth from "@/pages/Auth";
import Feedback from "@/pages/Feedback";
import TeacherDashboard from "@/pages/TeacherDashboard";
import AdminDashboard from "@/pages/AdminDashboard";
import Sources from "@/pages/Sources";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/training" component={Training} />
      <Route path="/quiz" component={Quiz} />
      <Route path="/results" component={Results} />
      <Route path="/rooms" component={Rooms} />
      <Route path="/assistant" component={Assistant} />
      <Route path="/sources" component={Sources} />
      <Route path="/login" component={Auth} />
      <Route path="/feedback" component={Feedback} />
      <Route path="/teacher" component={TeacherDashboard} />
      <Route path="/admin" component={AdminDashboard} />
      <Route path="/404" component={NotFound} />
      <Route component={NotFound} />
    </Switch>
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
