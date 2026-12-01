import { useState } from "react";
import { Search, X } from "lucide-react";
import Autocomplete from "./Autocomplete";
import Avatar from "./Avatar";

/** One row in a user suggestion list. */
export function UserOption({ user }) {
  return (
    <span className="flex items-center gap-2.5">
      <Avatar size="xs" name={user.full_name} src={user.profile_pic} className="ring-0" />
      <span className="min-w-0 flex-1 truncate font-medium">{user.full_name}</span>
      {user.mobile_number && <span className="text-xs tabular-nums text-slate-400">{user.mobile_number}</span>}
    </span>
  );
}

/**
 * Multi-select people search (rescue team members).
 *   value     [{ id, full_name, mobile_number? }]
 *   fetchUsers async (query) => users[]
 */
export default function PeoplePicker({ value = [], onChange, fetchUsers, placeholder = "Search by name or number…" }) {
  const [query, setQuery] = useState("");

  return (
    <div className="space-y-2.5">
      <Autocomplete
        value={query}
        onChange={setQuery}
        leftIcon={Search}
        placeholder={placeholder}
        emptyText="No matching people"
        fetchOptions={async (q) => (await fetchUsers(q)).filter((u) => !value.some((s) => s.id === u.id))}
        onSelect={(u) => {
          onChange([...value, u]);
          setQuery("");
        }}
        renderOption={(u) => <UserOption user={u} />}
      />
      {value.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {value.map((p) => (
            <span key={p.id} className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white py-1 pl-1 pr-1.5 text-sm font-medium text-slate-700 shadow-sm">
              <Avatar size="xs" name={p.full_name} src={p.profile_pic} className="ring-0" />
              {p.full_name || `User #${p.id}`}
              <button
                type="button"
                onClick={() => onChange(value.filter((x) => x.id !== p.id))}
                className="rounded-full p-0.5 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                aria-label={`Remove ${p.full_name}`}
              >
                <X size={13} />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
