import type { Task } from "./model";

export function dependencyPaths(tasks: Task[]) {
  const byId = new Map(tasks.map((task) => [task.id, task]));
  return new Map(
    tasks.map((task) => {
      const path: Task[] = [];
      const seen = new Set([task.id]);
      let next = task.dependency;
      let problem = "";
      while (next) {
        if (seen.has(next)) {
          problem = "As dependências formam um ciclo.";
          break;
        }
        const prerequisite = byId.get(next);
        if (!prerequisite) {
          problem = "Pré-requisito inexistente.";
          break;
        }
        seen.add(next);
        path.push(prerequisite);
        next = prerequisite.dependency;
      }
      return [task.id, { path, problem }] as const;
    }),
  );
}
