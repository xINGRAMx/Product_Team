import type { Decision } from "@/db/schema";

const heading = "px-3.5 py-2.5 font-medium text-[13px] text-muted";
const cell = "border-line border-t px-3.5 py-3 align-top";

export function DecisionTable({ decisions }: { decisions: Decision[] }) {
  return (
    <section
      aria-labelledby="decisions-title"
      className="flex min-w-0 flex-col gap-2.5"
    >
      <h2 id="decisions-title" className="font-display font-semibold text-lg">
        Decisions the PM made for you
      </h2>
      <div className="overflow-x-auto rounded-xl border border-line bg-field/70">
        <table className="w-full min-w-[520px] text-left">
          <thead>
            <tr>
              <th scope="col" className={`w-[30%] ${heading}`}>
                Problem
              </th>
              <th scope="col" className={`w-[30%] ${heading}`}>
                Decision
              </th>
              <th scope="col" className={heading}>
                Why
              </th>
            </tr>
          </thead>
          <tbody>
            {decisions.length === 0 ? (
              <tr>
                <td colSpan={3} className={`${cell} text-soft`}>
                  No decisions yet. Smaller choices the PM makes alone will be
                  listed here.
                </td>
              </tr>
            ) : (
              decisions.map((item) => (
                <tr key={item.id}>
                  <th scope="row" className={`${cell} font-medium`}>
                    {item.problem}
                  </th>
                  <td className={cell}>{item.decision}</td>
                  <td className={`${cell} text-soft`}>{item.reason}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
