
import { useEffect, useState } from "react";
import {
  Bell,
  X,
  Check,
  CheckCheck,
  CalendarClock,
  Target,
  Activity,
  AlertCircle,
  LoaderCircle,
} from "lucide-react";

import taskService from "../../services/taskService";
import goalService from "../../services/goalService";
import habitService from "../../services/habitService";

import "./NotificationCenter.css";

interface Notification {
  id: string;
  title: string;
  message: string;
  type: "task" | "goal" | "habit";
  date?: string;
  page: string;
}

interface NotificationCenterProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (page: string) => void;
  onUnreadCountChange: (count: number) => void;
}

function NotificationCenter({
  isOpen,
  onClose,
  onNavigate,
  onUnreadCountChange,
}: NotificationCenterProps) {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [readNotifications, setReadNotifications] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const unreadCount = notifications.filter(
    (notification) => !readNotifications.includes(notification.id)
  ).length;

  useEffect(() => {
    onUnreadCountChange(unreadCount);
  }, [unreadCount, onUnreadCountChange]);

  useEffect(() => {
    let cancelled = false;

    async function loadNotifications() {
      try {
        setLoading(true);
        setError("");

        const results = await Promise.allSettled([
          taskService.getTasks(),
          goalService.getGoals(),
          habitService.getHabits(true),
        ]);

        if (cancelled) return;

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const generated: Notification[] = [];

        if (results[0].status === "fulfilled") {
          results[0].value.forEach((task) => {
            if (
              task.status !== "completed" &&
              task.due_date &&
              new Date(`${task.due_date}T00:00:00`) < today
            ) {
              generated.push({
                id: `task-${task.id}`,
                title: "Tarefa atrasada",
                message: task.title,
                type: "task",
                date: task.due_date,
                page: "Produtividade",
              });
            }
          });
        }

        if (results[1].status === "fulfilled") {
          results[1].value.forEach((goal) => {
            if (
              goal.status !== "completed" &&
              goal.status !== "cancelled" &&
              goal.target_date &&
              new Date(`${goal.target_date}T00:00:00`) < today
            ) {
              generated.push({
                id: `goal-${goal.id}`,
                title: "Meta com prazo vencido",
                message: goal.title,
                type: "goal",
                date: goal.target_date,
                page: "Metas",
              });
            }
          });
        }

        if (results[2].status === "fulfilled") {
          results[2].value.forEach((habit) => {
            if (habit.is_active) {
              generated.push({
                id: `habit-${habit.id}`,
                title: "Lembrete de hábito",
                message: habit.title,
                type: "habit",
                page: "Hábitos",
              });
            }
          });
        }

        if (results.every((result) => result.status === "rejected")) {
          setError("Não foi possível carregar as notificações.");
          return;
        }

        setNotifications(generated);
      } catch {
        if (!cancelled) {
          setError("Não foi possível carregar as notificações.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadNotifications();

    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  function markAsRead(id: string) {
    setReadNotifications((current) =>
      current.includes(id) ? current : [...current, id]
    );
  }

  function markAllAsRead() {
    setReadNotifications(
      notifications.map((notification) => notification.id)
    );
  }

  function handleNotificationClick(notification: Notification) {
    markAsRead(notification.id);
    onNavigate(notification.page);
    onClose();
  }

  function formatDate(date?: string) {
    if (!date) return "";

    return new Date(`${date}T00:00:00`).toLocaleDateString("pt-BR");
  }

  function getIcon(type: Notification["type"]) {
    if (type === "task") return <CalendarClock size={19} />;
    if (type === "goal") return <Target size={19} />;
    return <Activity size={19} />;
  }

  if (!isOpen) return null;

  return (
    <div className="notification-overlay" onClick={onClose}>
      <section
        className="notification-center"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Central de notificações"
      >
        <header className="notification-header">
          <div>
            <span className="notification-eyebrow">VYKO · ALERTAS</span>
            <h2>Notificações</h2>
            <p>
              {unreadCount > 0
                ? `${unreadCount} notificações não lidas`
                : "Você está em dia com seus avisos."}
            </p>
          </div>

          <button
            className="notification-close"
            onClick={onClose}
            aria-label="Fechar notificações"
          >
            <X size={20} />
          </button>
        </header>

        {notifications.length > 0 && (
          <div className="notification-toolbar">
            <span>{notifications.length} avisos encontrados</span>

            {unreadCount > 0 && (
              <button onClick={markAllAsRead}>
                <CheckCheck size={15} />
                Marcar todas como lidas
              </button>
            )}
          </div>
        )}

        <div className="notification-list">
          {loading ? (
            <div className="notification-state">
              <LoaderCircle className="notification-spinner" size={25} />
              <span>Verificando seus avisos...</span>
            </div>
          ) : error ? (
            <div className="notification-state">
              <AlertCircle size={25} />
              <span>{error}</span>
            </div>
          ) : notifications.length === 0 ? (
            <div className="notification-state">
              <div className="notification-empty-icon">
                <Bell size={25} />
              </div>
              <strong>Nenhuma notificação por aqui</strong>
              <span>
                Quando alguma tarefa ou meta precisar de atenção, você verá
                o aviso nesta central.
              </span>
            </div>
          ) : (
            notifications.map((notification) => {
              const isRead = readNotifications.includes(notification.id);

              return (
                <article
                  key={notification.id}
                  className={`notification-item ${
                    isRead ? "is-read" : "is-unread"
                  }`}
                >
                  <button
                    className="notification-content"
                    onClick={() => handleNotificationClick(notification)}
                  >
                    <div className={`notification-icon ${notification.type}`}>
                      {getIcon(notification.type)}
                    </div>

                    <div className="notification-info">
                      <strong>{notification.title}</strong>
                      <span>{notification.message}</span>
                      {notification.date && (
                        <small>
                          Prazo: {formatDate(notification.date)}
                        </small>
                      )}
                    </div>

                    {!isRead && (
                      <span className="notification-unread-dot" />
                    )}
                  </button>

                  {!isRead && (
                    <button
                      className="notification-read-button"
                      onClick={() => markAsRead(notification.id)}
                      title="Marcar como lida"
                      aria-label="Marcar como lida"
                    >
                      <Check size={16} />
                    </button>
                  )}
                </article>
              );
            })
          )}
        </div>

        <footer className="notification-footer">
          <span>VYKO · Organize sua vida, do seu jeito.</span>
        </footer>
      </section>
    </div>
  );
}

export default NotificationCenter;
