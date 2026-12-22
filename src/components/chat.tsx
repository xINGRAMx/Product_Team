export function Chat() {
  return (
    <section
      aria-labelledby="chat-title"
      className="flex min-w-0 flex-col gap-3.5 border-line bg-void/55 px-6 py-5 max-lg:border-t lg:border-r"
    >
      <h2 id="chat-title" className="font-display font-semibold text-lg">
        Chat with the PM
      </h2>
      <p className="text-soft">
        The PM isn’t connected yet. Once it is, you give it a goal here.
      </p>
      <form className="mt-auto flex gap-2">
        <input
          aria-label="Message"
          disabled
          placeholder="Message the PM"
          className="min-h-11 min-w-0 flex-1 rounded-[10px] border border-control bg-field px-3.5 text-base placeholder:text-muted disabled:cursor-not-allowed"
        />
        <button
          type="submit"
          disabled
          className="min-h-11 rounded-[10px] border border-control px-4 font-semibold disabled:cursor-not-allowed disabled:text-muted"
        >
          Send
        </button>
      </form>
    </section>
  );
}
