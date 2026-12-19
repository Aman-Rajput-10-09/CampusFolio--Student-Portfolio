import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  Lock,
  Mail,
  User as UserIcon,
  UserCheck,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AuthShell } from "../components/AuthShell";
import { ApiError, apiRequest } from "../lib/api";
import type { User } from "../types";

const DEFAULT_DEPARTMENTS = ["Information Technology"];

export function RegisterPage() {
  const [role, setRole] = useState<"student" | "faculty">("student");
  const [allowedDepartments, setAllowedDepartments] = useState<string[]>(DEFAULT_DEPARTMENTS);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [department, setDepartment] = useState(DEFAULT_DEPARTMENTS[0]);
  const [rollNumber, setRollNumber] = useState("");
  const [yearOfStudy, setYearOfStudy] = useState(1);
  const [employeeId, setEmployeeId] = useState("");
  const [designation, setDesignation] = useState("Assistant Professor");
  const [specialization, setSpecialization] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [createdUser, setCreatedUser] = useState<User | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    apiRequest<{ departments: string[] }>("/auth/registration-options")
      .then((res) => {
        if (!active || !res?.departments?.length) return;
        setAllowedDepartments(res.departments);
        setDepartment((prev) =>
          res.departments.includes(prev) ? prev : res.departments[0]
        );
      })
      .catch(() => {
        // Keep safe default if options endpoint is unreachable
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const payload =
        role === "student"
          ? {
              email,
              full_name: fullName,
              password,
              role: "student",
              department,
              roll_number: rollNumber,
              year_of_study: Number(yearOfStudy),
            }
          : {
              email,
              full_name: fullName,
              password,
              role: "faculty",
              department,
              employee_id: employeeId,
              designation,
              specialization,
            };

      const user = await apiRequest<User>("/auth/register", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      setCreatedUser(user);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Registration failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (createdUser) {
    return (
      <AuthShell
        title="Registration Submitted"
        subtitle="Your account request is now in the admin verification queue."
        maxWidthClass="max-w-md"
      >
        <div className="rounded-2xl border border-slate-200/90 bg-white p-8 text-center shadow-lg shadow-slate-900/5">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200">
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <p className="mt-4 text-sm leading-relaxed text-slate-600">
            Welcome, <span className="font-bold text-slate-900">{createdUser.full_name}</span>.
            Your <span className="capitalize font-medium">{createdUser.role}</span> account has been created
            with status{" "}
            <span className="inline-flex rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800 ring-1 ring-amber-200">
              Pending Approval
            </span>.
          </p>
          <p className="mt-3 text-xs leading-relaxed text-slate-500">
            Once an administrator verifies and activates your account, you will be able to sign in.
          </p>
          <Link to="/login" className="btn-primary mt-6 w-full !rounded-xl !py-2.5">
            Back to Sign in
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Request an account"
      subtitle="Accounts start pending approval until verified by an administrator."
      maxWidthClass="max-w-xl"
    >
      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-lg shadow-slate-900/5 sm:p-7"
      >
        {/* Role Toggle Cards */}
        <div className="grid grid-cols-2 gap-2.5">
          {[
            { id: "student" as const, label: "Student", desc: "Build your portfolio", icon: GraduationCap },
            { id: "faculty" as const, label: "Faculty / Teacher", desc: "Discover & mentor talent", icon: UserCheck },
          ].map(({ id, label, desc, icon: Icon }) => {
            const active = role === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setRole(id)}
                className={
                  "flex items-center gap-2.5 rounded-xl border p-3 text-left transition " +
                  (active
                    ? "border-brand-600 bg-brand-50/70 ring-1 ring-brand-500"
                    : "border-slate-200 bg-slate-50/60 hover:border-brand-300 hover:bg-white")
                }
              >
                <span
                  className={
                    "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg " +
                    (active ? "bg-brand-600 text-white" : "bg-white text-slate-500 ring-1 ring-slate-200")
                  }
                >
                  <Icon className="h-4 w-4" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-xs font-bold text-slate-900">{label}</span>
                  <span className="hidden truncate text-[11px] text-slate-500 sm:block">{desc}</span>
                </span>
              </button>
            );
          })}
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="full_name" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Full name
            </label>
            <div className="relative">
              <UserIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="full_name"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder={role === "student" ? "Alice Johnson" : "Dr. Priya Nair"}
                className="input-field !rounded-xl !py-2.5 !pl-10"
              />
            </div>
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="reg_email" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
              University email
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="reg_email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@university.edu"
                className="input-field !rounded-xl !py-2.5 !pl-10"
              />
            </div>
          </div>

          <div>
            <label htmlFor="reg_pass" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="reg_pass"
                type={showPassword ? "text" : "password"}
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 8 characters"
                className="input-field !rounded-xl !py-2.5 !pl-10 !pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide entry" : "Show entry"}
                title={showPassword ? "Hide password" : "Show password"}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 transition hover:text-slate-700"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="department" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Department
            </label>
            <select
              id="department"
              required
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="input-field !rounded-xl !py-2.5"
            >
              {allowedDepartments.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
            {allowedDepartments.length === 1 && (
              <p className="mt-1 text-[11px] text-slate-500">
                Currently open to {allowedDepartments[0]} students.
              </p>
            )}
          </div>

          {role === "student" ? (
            <>
              <div>
                <label htmlFor="roll" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Roll number
                </label>
                <input
                  id="roll"
                  required
                  value={rollNumber}
                  onChange={(e) => setRollNumber(e.target.value)}
                  placeholder="UE268001"
                  className="input-field !rounded-xl !py-2.5"
                />
              </div>
              <div>
                <label htmlFor="year" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Year of study
                </label>
                <select
                  id="year"
                  value={yearOfStudy}
                  onChange={(e) => setYearOfStudy(Number(e.target.value))}
                  className="input-field !rounded-xl !py-2.5"
                >
                  {[1, 2, 3, 4, 5, 6].map((y) => (
                    <option key={y} value={y}>
                      Year {y}
                    </option>
                  ))}
                </select>
              </div>
            </>
          ) : (
            <>
              <div>
                <label htmlFor="emp_id" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Employee ID
                </label>
                <input
                  id="emp_id"
                  required
                  value={employeeId}
                  onChange={(e) => setEmployeeId(e.target.value)}
                  placeholder="FAC-204"
                  className="input-field !rounded-xl !py-2.5"
                />
              </div>
              <div>
                <label htmlFor="designation" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Designation
                </label>
                <input
                  id="designation"
                  value={designation}
                  onChange={(e) => setDesignation(e.target.value)}
                  placeholder="Associate Professor"
                  className="input-field !rounded-xl !py-2.5"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="specialization" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Specialization
                </label>
                <input
                  id="specialization"
                  value={specialization}
                  onChange={(e) => setSpecialization(e.target.value)}
                  placeholder="Machine Learning, Distributed Systems"
                  className="input-field !rounded-xl !py-2.5"
                />
              </div>
            </>
          )}
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="btn-primary w-full !rounded-xl !py-2.5 text-sm font-semibold shadow-sm"
        >
          {submitting ? "Submitting..." : "Submit for Admin Verification"}
          {!submitting && <ArrowRight className="h-4 w-4" />}
        </button>

        <div className="border-t border-slate-100 pt-4 text-center text-sm text-slate-600">
          Already verified?{" "}
          <Link to="/login" className="font-semibold text-brand-700 hover:underline">
            Sign in
          </Link>
        </div>
      </form>
    </AuthShell>
  );
}
