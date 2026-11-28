
const form = document.getElementById("loginForm");
const passwordInput = document.getElementById("password");
const togglePassword = document.getElementById("togglePassword");
const message = document.getElementById("message");
const loginButton = form.querySelector(".login-btn");

// Show / Hide Password
togglePassword.addEventListener("click", () => {
    const isPassword = passwordInput.type === "password";

    passwordInput.type = isPassword ? "text" : "password";
    togglePassword.textContent = isPassword ? "Hide" : "Show";
    togglePassword.setAttribute(
        "aria-label",
        isPassword ? "Hide password" : "Show password"
    );
});

// Login Form
form.addEventListener("submit", async (e) => {
    e.preventDefault();

    message.textContent = "";

    const email = document.getElementById("email").value.trim();
    const password = passwordInput.value;

    if (!email || !password) {
        message.textContent = "Please enter your email and password.";
        return;
    }

    loginButton.disabled = true;
    loginButton.innerHTML = "Signing in...";

    try {
        const response = await fetch("/login", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
    email,
    password,
    remember_me: document.getElementById("rememberMe").checked
})
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
            message.textContent =
                result.message || "Login failed. Please try again.";
            return;
        }

        if (!result.user || !result.user.role) {
            message.textContent = "Invalid login response. Please contact support.";
            return;
        }

        localStorage.setItem("user", JSON.stringify(result.user));

        // Redirect according to role
        switch (result.user.role) {
            case "admin":
                window.location.href = "/admin";
                break;

            case "technician":
                window.location.href = "/technicians";
                break;

            case "customer":
                window.location.href = "/customer";
                break;

            default:
                message.textContent = "Your account role is not recognized.";
                localStorage.removeItem("user");
        }

    } catch (error) {
        message.textContent =
            "Unable to connect to the server. Please try again.";
        console.error("Login error:", error);

    } finally {
        loginButton.disabled = false;
        loginButton.innerHTML = 'Sign In <span>→</span>';
    }
});
