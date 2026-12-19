import { AlertCircle, CheckCircle2, GraduationCap } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ApiError, apiRequest } from "../lib/api";
import type { User } from "../types";

const DEFAULT_DEPARTMENTS = ["Information Technology"];

export function RegisterPage() {
  const [role, setRole] = useState<"student" | "faculty">("student");
  const [allowedDepartments, setAllowedDepartments] = useState<string[]>(DEFAULT_DEPARTMENTS);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [department, setDepartment] = useState(DEFAULT_DEPARTMENTS[0]);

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
  const [rollNumber, setRollNumber] = useState("");
  const [yearOfStudy, setYearOfStudy] = useState(1);
  const [employeeId, setEmployeeId] = useState("");
  const [designation, setDesignation] = useState("Assistant Professor");
  const [specialization, setSpecialization] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [createdUser, setCreatedUser] = useState<User | null>(null);
  const [submitting, setSubmitting] = useState(false);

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
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
        <div className="card w-full max-w-md p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-xl font-bold text-slate-900">Registration Submitted</h1>
          <p className="mt-2 text-sm text-slate-600">
            Welcome, <span className="font-semibold text-slate-900">{createdUser.full_name}</span>.
            Your <span className="capitalize">{createdUser.role}</span> account has been created
            with status{" "}
            <span className="font-semibold text-amber-700">Pending Approval</span>.
          </p>
          <p className="mt-3 text-sm text-slate-500">
            Once an administrator verifies and activates your account, you will be able to sign in.
          </p>
          <Link to="/login" className="btn-primary mt-6 w-full !py-2.5">
            Back to Sign in
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-lg">
        <div className="mb-6 text-center">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-white shadow">
              <GraduationCap className="h-5 w-5" />
            </div>
            <span className="text-xl font-bold text-slate-900">CampusFolio</span>
          </Link>
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
            Request an account
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Accounts start deactivated until approved by an administrator.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="card space-y-5 p-7">
          <div className="grid grid-cols-2 gap-2 rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setRole("student")}
              className={`rounded-md py-2 text-sm font-medium transition ${
                role === "student"
                  ? "bg-white text-brand-700 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Student
            </button>
            <button
              type="button"
              onClick={() => setRole("faculty")}
              className={`rounded-md py-2 text-sm font-medium transition ${
                role === "faculty"
                  ? "bg-white text-brand-700 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Faculty / Teacher
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="full_name" className="mb-1 block text-sm font-medium text-slate-700">
                Full name
              </label>
              <input
                id="full_name"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder={role === "student" ? "Alice Johnson" : "Dr. Priya Nair"}
                className="input-field"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="reg_email" className="mb-1 block text-sm font-medium text-slate-700">
                University email
              </label>
              <input
                id="reg_email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@university.edu"
                className="input-field"
              />
            </div>

            <div>
              <label htmlFor="reg_pass" className="mb-1 block text-sm font-medium text-slate-700">
                Password
              </label>
              <input
                id="reg_pass"
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 8 characters"
                className="input-field"
              />
            </div>

            <div>
              <label htmlFor="department" className="mb-1 block text-sm font-medium text-slate-700">
                Department
              </label>
              <select
                id="department"
                required
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="input-field"
              >
                {allowedDepartments.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
              {allowedDepartments.length === 1 && (
                <p className="mt-1 text-[11px] text-slate-500">
                  Currently open to {allowedDepartments[0]} students. More departments coming soon.
                </p>
              )}
            </div>

            {role === "student" ? (
              <>
                <div>
                  <label htmlFor="roll" className="mb-1 block text-sm font-medium text-slate-700">
                    Roll number
                  </label>
                  <input
                    id="roll"
                    required
                    value={rollNumber}
                    onChange={(e) => setRollNumber(e.target.value)}
                    placeholder="CS2026-001"
                    className="input-field"
                  />
                </div>
                <div>
                  <label htmlFor="year" className="mb-1 block text-sm font-medium text-slate-700">
                    Year of study
                  </label>
                  <select
                    id="year"
                    value={yearOfStudy}
                    onChange={(e) => setYearOfStudy(Number(e.target.value))}
                    className="input-field"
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
                  <label htmlFor="emp_id" className="mb-1 block text-sm font-medium text-slate-700">
                    Employee ID
                  </label>
                  <input
                    id="emp_id"
                    required
                    value={employeeId}
                    onChange={(e) => setEmployeeId(e.target.value)}
                    placeholder="FAC-204"
                    className="input-field"
                  />
                </div>
                <div>
                  <label
                    htmlFor="designation"
                    className="mb-1 block text-sm font-medium text-slate-700"
                  >
                    Designation
                  </label>
                  <input
                    id="designation"
                    value={designation}
                    onChange={(e) => setDesignation(e.target.value)}
                    placeholder="Associate Professor"
                    className="input-field"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label
                    htmlFor="specialization"
                    className="mb-1 block text-sm font-medium text-slate-700"
                  >
                    Specialization
                  </label>
                  <input
                    id="specialization"
                    value={specialization}
                    onChange={(e) => setSpecialization(e.target.value)}
                    placeholder="Machine Learning, Distributed Systems"
                    className="input-field"
                  />
                </div>
              </>
            )}
          </div>

          <button type="submit" disabled={submitting} className="btn-primary w-full !py-2.5">
            {submitting ? "Submitting..." : "Submit for Admin Verification"}
          </button>

          <p className="text-center text-sm text-slate-600">
            Already verified?{" "}
            <Link to="/login" className="font-semibold text-brand-600 hover:text-brand-700">
              Sign in
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
