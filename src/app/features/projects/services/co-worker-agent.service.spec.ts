import { TestBed } from '@angular/core/testing';
import { CoWorkerAgentService } from './co-worker-agent.service';
import { TaskBoardService } from './task-board.service';

describe('CoWorkerAgentService', () => {
  let agent: CoWorkerAgentService;
  let board: TaskBoardService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    board = TestBed.inject(TaskBoardService);
    agent = TestBed.inject(CoWorkerAgentService);
    board.reset();
  });

  it('filters the board when asked to show a project', () => {
    const result = agent.parseCommand('Show me tasks for Finance');

    expect(result.applied).toBe(true);
    expect(board.projectFilter()).toBe('proj-finance');
    expect(board.filteredTasks().every(task => task.projectId === 'proj-finance')).toBe(true);
  });

  it('assigns a task to a team member by first name', () => {
    const result = agent.parseCommand('Assign T-102 to Sarah');

    expect(result.applied).toBe(true);
    expect(board.taskById('T-102')?.assigneeId).toBe('tm-2');
    expect(result.reply).toContain('Sarah Connor');
  });

  it('moves a task to another column', () => {
    agent.parseCommand('Move T-101 to done');

    expect(board.taskById('T-101')?.status).toBe('done');
  });

  it('raises priority on demand', () => {
    agent.parseCommand('Mark T-102 as urgent');

    expect(board.taskById('T-102')?.priority).toBe('urgent');
  });

  it('highlights urgent work', () => {
    const result = agent.parseCommand('What is urgent?');

    expect(board.highlightedTaskIds().length).toBeGreaterThan(0);
    expect(
      board
        .highlightedTaskIds()
        .every(id => board.taskById(id)?.priority === 'urgent')
    ).toBe(true);
    expect(result.tone).toBe('warning');
  });

  it('clears filters', () => {
    board.setProjectFilter('proj-finance');
    agent.parseCommand('clear filters');

    expect(board.projectFilter()).toBeNull();
  });

  it('falls back to help text for unknown input', () => {
    const result = agent.parseCommand('play some music');

    expect(result.applied).toBe(false);
    expect(result.reply).toContain('Show me tasks for Finance');
  });

  it('summarises a project with live metrics', () => {
    const summary = agent.getProjectSummary('proj-finance');

    expect(summary.headline).toContain('Finance');
    expect(summary.bullets.length).toBeGreaterThan(0);
  });

  it('suggests delegating unassigned work and applies it to the board', () => {
    const suggestions = agent.getTaskSuggestions('proj-maintenance');
    const delegate = suggestions.find(suggestion => suggestion.kind === 'delegate');

    expect(delegate).toBeDefined();
    agent.applySuggestion(delegate!);

    expect(board.taskById(delegate!.taskId)?.assigneeId).not.toBeNull();
    expect(agent.toasts().length).toBe(1);
  });

  it('tracks overdue tasks in project health', () => {
    const health = agent.health()['proj-maintenance'];

    expect(health.total).toBeGreaterThan(0);
    expect(health.overdue).toBeGreaterThan(0);
    expect(health.risk).not.toBe('healthy');
  });

  it('records both sides of a conversation', () => {
    const before = agent.messages().length;
    agent.ask('What is urgent?');

    expect(agent.messages().length).toBe(before + 2);
    expect(agent.messages()[before].role).toBe('user');
  });
});
