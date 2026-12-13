import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createFileRoute,
  Link,
  redirect,
  useNavigate,
} from "@tanstack/react-router";
import { ArrowRight, BookOpen, Clock, Sparkles } from "lucide-react";
import * as React from "react";

import { SessionsService } from "@/client";
import { AppNavbar } from "@/components/Common/AppNavbar";
import { Footer } from "@/components/Common/Footer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useOrbTransition } from "@/components/Session/OrbTransitionProvider";
import useAuth, { isLoggedIn } from "@/hooks/useAuth";
import useCustomToast from "@/hooks/useCustomToast";
import { usePosition } from "@/hooks/usePosition";

export const Route = createFileRoute("/dashboard")({
  beforeLoad: async () => {
    if (!isLoggedIn()) {
      throw redirect({
        to: "/login",
      });
    }
  },
  head: () => ({
    meta: [
      {
        title: "Dashboard - Deliberate AI",
      },
    ],
  }),
  component: DashboardPage,
});

function DashboardPage() {
  const { ref: dashboardOrbTargetRef, position: dashboardOrbPosition } =
    usePosition();
  const { reportDashboardPosition, beginSession } = useOrbTransition();
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { showErrorToast } = useCustomToast();
  const [topicInput, setTopicInput] = React.useState("");
  const [pendingSessionId, setPendingSessionId] = React.useState<string | null>(
    null,
  );

  React.useEffect(() => {
    if (dashboardOrbPosition) {
      reportDashboardPosition(dashboardOrbPosition);
    }
  }, [dashboardOrbPosition, reportDashboardPosition]);

  const { data: sessionsData, isLoading: isLoadingSessions } = useQuery({
    queryKey: ["sessions"],
    queryFn: async () => {
      const response = await SessionsService.readSessions({});
      return response.data;
    },
  });

  const createSessionMutation = useMutation({
    mutationFn: async ({ title }: { title: string }) => {
      const response = await SessionsService.createSession({
        body: {
          title: title.trim() || `Sesión de aprendizaje`,
        },
      });
      return response.data;
    },
    onSuccess: (newSession) => {
      queryClient.invalidateQueries({ queryKey: ["sessions"] });
      beginSession();
      setPendingSessionId(newSession.id);
    },
    onError: (err: Error) => {
      ``;
      showErrorToast(err.message || "Failed to create learning session");
    },
  });

  const handleStartSession = (e: React.FormEvent) => {
    e.preventDefault();
    if (!topicInput.trim() || createSessionMutation.isPending) return;
    createSessionMutation.mutate({ title: topicInput });
  };

  const displayName = user?.full_name || user?.email || "Learner";

  return (
    <div
      className={`flex min-h-screen flex-col bg-background relative ${
        pendingSessionId ? "dashboard-transition-out" : ""
      }`}
      onAnimationEnd={(event) => {
        if (
          event.target !== event.currentTarget ||
          event.animationName !== "dashboard-fade-out" ||
          !pendingSessionId
        ) {
          return;
        }

        navigate({
          to: "/s/$id",
          params: { id: pendingSessionId },
        });
      }}
    >
      <AppNavbar />

      <main className="flex-1 px-6 py-10 md:px-12 lg:px-16">
        <div className="mx-auto max-w-7xl">
          {/* Hero Section with 2-column grid */}
          <div className="flex justify-center items-center grid grid-cols-1 gap-12 lg:grid-cols-12">
            {/* First Column */}
            <div className="flex flex-col justify-start lg:col-span-7 lg:border-r lg:border-border lg:pr-12">
              <div className="flex flex-row">
                <div className="space-y-4 flex flex-col justify-center">
                  <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl md:text-5xl">
                    Welcome Back {displayName}!
                  </h1>
                  <p className="text-lg text-muted-foreground">
                    What do you want to learn today?
                  </p>
                </div>
                {/* Target box for the root-owned orb. */}
                <div
                  className="h-32 w-32 shrink-0"
                  ref={dashboardOrbTargetRef}
                  aria-hidden="true"
                />
              </div>

              {/* Input for starting a new learning session */}
              <form onSubmit={handleStartSession} className="mt-8 space-y-4">
                <Input
                  type="text"
                  placeholder="Enter what do you want to learn today"
                  value={topicInput}
                  onChange={(e) => setTopicInput(e.target.value)}
                  disabled={createSessionMutation.isPending}
                  className="h-12 text-base shadow-sm"
                />
              </form>
            </div>

            {/* Second Column */}
            <div className="flex flex-col lg:col-span-5">
              <div className="mb-6 flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold tracking-tight">
                    Your previous sessions
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    Click one of the sessions to see the results for your
                    previous intensive sessions
                  </p>
                </div>
                {sessionsData && sessionsData.count > 0 && (
                  <Badge variant="secondary" className="font-mono text-xs">
                    {sessionsData.count}{" "}
                    {sessionsData.count === 1 ? "session" : "sessions"}
                  </Badge>
                )}
              </div>

              {/* Section Learning Sessions */}
              <div className="space-y-3">
                {isLoadingSessions ? (
                  <div className="space-y-3">
                    {[1, 2, 3].map((i) => (
                      <div
                        key={i}
                        className="h-20 animate-pulse rounded-lg border bg-muted/40"
                      />
                    ))}
                  </div>
                ) : !sessionsData || sessionsData.data.length === 0 ? (
                  <Card className="border-dashed bg-muted/20">
                    <CardHeader className="text-center py-8">
                      <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-muted">
                        <BookOpen className="h-6 w-6 text-muted-foreground" />
                      </div>
                      <CardTitle className="text-base">
                        No active learning sessions
                      </CardTitle>
                      <CardDescription className="text-sm">
                        There are no learning sessions active yet. Get started
                        by entering a topic to learn to create your first
                        session!
                      </CardDescription>
                    </CardHeader>
                  </Card>
                ) : (
                  <div className="space-y-3 overflow-y-auto max-h-[480px] pr-1">
                    {sessionsData.data.map((session) => (
                      <Card
                        key={session.id}
                        className="group transition-all hover:border-primary/50 hover:shadow-sm py-2"
                      >
                        <CardContent className="flex items-center justify-between p-4">
                          <div className="min-w-0 flex-1 space-y-1">
                            <Link
                              to="/s/$id"
                              params={{ id: session.id }}
                              className="font-medium text-foreground hover:underline line-clamp-1"
                            >
                              {session.title}
                            </Link>
                            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                              <Clock className="h-3.5 w-3.5" />
                              <span>
                                {new Date(
                                  session.last_active,
                                ).toLocaleDateString(undefined, {
                                  month: "short",
                                  day: "numeric",
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}
                              </span>
                              <span>•</span>
                              <Badge
                                variant="outline"
                                className="px-1.5 py-0 text-[10px] uppercase font-mono tracking-wider text-primary border-primary/30"
                              >
                                {session.technology || "python"}
                              </Badge>
                            </div>
                          </div>
                          <Button
                            asChild
                            variant="ghost"
                            size="icon"
                            className="ml-3 shrink-0 text-muted-foreground group-hover:text-primary"
                          >
                            <Link to="/s/$id" params={{ id: session.id }}>
                              <ArrowRight className="h-4 w-4" />
                            </Link>
                          </Button>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
