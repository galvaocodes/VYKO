from datetime import date

from app.api.v1.habits import undo_completion
from app.core.security import hash_password
from app.models import FinanceTransaction, Habit, HabitCompletion, User
from app.schemas.finance import FinanceTransactionCreate
from app.services.finance_service import FinanceService
from app.services.profile_service import reset_workspace


def test_workspace_changes_preserve_other_accounts(db_session):
    db = db_session
    users = [
        User(name=name, email=f"{name}@example.com", hashed_password=hash_password("test-only-password"))
        for name in ("first", "second")
    ]
    db.add_all(users)
    db.flush()
    habits = [Habit(title="Ler", user_id=user.id) for user in users]
    db.add_all(habits)
    db.flush()
    db.add_all([HabitCompletion(habit_id=habit.id, completion_date=date.today()) for habit in habits])
    data = FinanceTransactionCreate(
        description="Livro", amount=25, transaction_type="expense",
        category="Estudos", transaction_date=date.today(),
    )
    entries = [FinanceService.create_transaction(db, user.id, data) for user in users]
    updated = FinanceService.update_transaction(
        db, entries[0].id, users[0].id, data.model_copy(update={"description": "Caderno"})
    )
    assert updated.description == "Caderno"
    undo_completion(habits[0].id, date.today(), db, users[0])
    assert db.query(HabitCompletion).count() == 1
    reset_workspace(db, users[0], "test-only-password")
    assert db.query(User).count() == 2
    assert db.query(Habit).one().user_id == users[1].id
    assert db.query(HabitCompletion).one().habit_id == habits[1].id
    assert db.query(FinanceTransaction).one().id == entries[1].id


def test_priority_can_be_changed_without_moving_the_deadline(db_session):
    from datetime import timedelta
    from app.api.v1.profile import PriorityChoice, get_priorities, save_priority
    from app.models import Task

    db = db_session
    user = User(name="Student", email="student@example.com", hashed_password="unused")
    db.add(user)
    db.flush()
    today = date.today()
    tomorrow = today + timedelta(days=1)
    task = Task(user_id=user.id, title="Revisar", priority="high", status="pending", due_date=today)
    db.add(task)
    db.commit()
    choice = PriorityChoice(day=tomorrow, task_id=task.id)
    save_priority(choice, db, user)
    save_priority(choice, db, user)
    assert task.due_date == today
    assert [row.task_id for row in get_priorities(today, tomorrow, db, user)] == [task.id]
    save_priority(PriorityChoice(day=tomorrow, task_id=None), db, user)
    assert get_priorities(today, tomorrow, db, user)[0].task_id is None
