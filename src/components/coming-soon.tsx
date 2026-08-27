export function ComingSoon({ title, description }: { title: string; description: string }) {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="display-serif text-2xl font-semibold text-ink">{title}</h1>
        <p className="text-sm text-ink-muted">{description}</p>
      </div>

      <div className="rounded-2xl border border-dashed border-border bg-surface px-6 py-10 text-center">
        <p className="display-serif text-lg text-ink">Próximamente</p>
        <p className="mx-auto mt-1 max-w-xs text-sm text-ink-muted">
          Todavía no está construido — es una idea para una próxima etapa.
        </p>
      </div>
    </div>
  );
}
