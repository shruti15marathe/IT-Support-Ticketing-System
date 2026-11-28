
// ---------- Load Reports ----------

async function loadReports() {
    try {
        const res = await fetch("/admin/reports");

        if (!res.ok) {
            throw new Error("Unable to load reports");
        }

        const data = await res.json();

        document.getElementById("totalCount").innerText = data.total;
        document.getElementById("openCount").innerText = data.open;
        document.getElementById("progressCount").innerText = data.progress;
        document.getElementById("resolvedCount").innerText = data.resolved;

        // Priority Distribution
        const priority = document.getElementById("priorityChart");
        priority.innerHTML = "";

        data.priority.forEach(p => {
            priority.innerHTML += `
                <div class="d-flex justify-content-between mb-2">
                    <span>${p.priority}</span>
                    <strong>${p.count}</strong>
                </div>
            `;
        });

        // Technician Workload
        const tech = document.getElementById("techChart");
        tech.innerHTML = "";

        data.technicians.forEach(t => {
            tech.innerHTML += `
                <div class="d-flex justify-content-between mb-2">
                    <span>${t.full_name}</span>
                    <strong>${t.tickets}</strong>
                </div>
            `;
        });

    } catch (error) {
        console.error("Reports error:", error);
    }
}


// ---------- Show Tickets By Status ----------

async function showActiveTickets(status) {

    const modal = document.getElementById("activeTicketsModal");
    const tableBody = document.getElementById("activeTicketsBody");
    const total = document.getElementById("activeTicketTotal");

    const title = document.getElementById("activeTicketsTitle");
    const subtitle = document.getElementById("activeTicketsSubtitle");
    const footerText = document.getElementById("activeTicketsFooterText");

    const statusTitles = {
        "Open": "Open Tickets",
        "In Progress": "In Progress Tickets",
        "Resolved": "Resolved Tickets"
    };

    if (!statusTitles[status]) {
        return;
    }

    modal.classList.add("show");

    // Update modal heading
    if (title) {
        title.textContent = statusTitles[status];
    }

    if (subtitle) {
        subtitle.textContent = `Showing tickets with status: ${status}`;
    }

    if (footerText) {
        footerText.textContent = `Showing ${status} tickets`;
    }

    tableBody.innerHTML = `
        <tr>
            <td colspan="6" class="text-center py-4">
                Loading ${status} tickets...
            </td>
        </tr>
    `;

    total.innerText = "0";

    try {

        const response = await fetch(
            `/admin/active-tickets?status=${encodeURIComponent(status)}`
        );

        if (!response.ok) {
            throw new Error("Unable to fetch tickets");
        }

        const tickets = await response.json();

        total.innerText = tickets.length;
        tableBody.innerHTML = "";

        if (tickets.length === 0) {

            tableBody.innerHTML = `
                <tr>
                    <td colspan="6" class="text-center py-4">
                        No ${status} tickets found.
                    </td>
                </tr>
            `;

            return;
        }

        tickets.forEach(ticket => {

            const row = document.createElement("tr");

            // Ticket number
            const idCell = document.createElement("td");
            const ticketLink = document.createElement("a");

            ticketLink.href =
                `/ticket/view/${encodeURIComponent(ticket.ticket_number)}`;

            ticketLink.textContent = ticket.ticket_number;
            ticketLink.style.fontWeight = "600";
            ticketLink.style.color = "#2563eb";

            idCell.appendChild(ticketLink);
            row.appendChild(idCell);

            // Subject
            const subjectCell = document.createElement("td");
            subjectCell.textContent = ticket.subject || "No subject";
            row.appendChild(subjectCell);

            // Technician
            const technicianCell = document.createElement("td");
            technicianCell.textContent =
                ticket.technician_name || "Unassigned";

            row.appendChild(technicianCell);

            // Priority
            const priorityCell = document.createElement("td");
            priorityCell.textContent = ticket.priority || "Medium";
            priorityCell.className = "priority-label";
            row.appendChild(priorityCell);

            // Status
            const statusCell = document.createElement("td");
            const statusBadge = document.createElement("span");

            statusBadge.classList.add("ticket-status-label");

            if (ticket.status === "Open") {
                statusBadge.classList.add("status-open");
            } else if (ticket.status === "Assigned") {
                statusBadge.classList.add("status-assigned");
            } else if (ticket.status === "In Progress") {
                statusBadge.classList.add("status-progress");
            } else if (ticket.status === "Resolved") {
                statusBadge.classList.add("status-resolved");
            }

            statusBadge.textContent = ticket.status;
            statusCell.appendChild(statusBadge);
            row.appendChild(statusCell);

            // Created date
            const dateCell = document.createElement("td");
            dateCell.textContent = ticket.created_at || "Not available";
            row.appendChild(dateCell);

            tableBody.appendChild(row);

        });

    } catch (error) {

        console.error("Tickets error:", error);

        tableBody.innerHTML = `
            <tr>
                <td colspan="6" class="text-center text-danger py-4">
                    Unable to load ${status} tickets. Please try again.
                </td>
            </tr>
        `;
    }
}


// ---------- Close Modal ----------

function closeActiveTickets() {
    document.getElementById("activeTicketsModal")
        .classList.remove("show");
}


// ---------- Card Click Events ----------

document.addEventListener("DOMContentLoaded", function () {

    loadReports();

    // Open card
    const openCard = document.getElementById("openTicketCard");

    if (openCard) {
        openCard.addEventListener("click", () => {
            showActiveTickets("Open");
        });
    }

    // In Progress card
    const progressCard = document.getElementById("progressTicketCard");

    if (progressCard) {
        progressCard.addEventListener("click", () => {
            showActiveTickets("In Progress");
        });
    }

    // Resolved card
    const resolvedCard = document.getElementById("resolvedTicketCard");

    if (resolvedCard) {
        resolvedCard.addEventListener("click", () => {
            showActiveTickets("Resolved");
        });
    }

    // Keyboard support
    [openCard, progressCard, resolvedCard].forEach(card => {

        if (!card) return;

        card.setAttribute("role", "button");
        card.setAttribute("tabindex", "0");

        card.addEventListener("keydown", function (event) {
            if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                card.click();
            }
        });

    });

    // Close buttons
    document.getElementById("closeActiveModal")
        ?.addEventListener("click", closeActiveTickets);

    document.getElementById("closeActiveModalFooter")
        ?.addEventListener("click", closeActiveTickets);

    // Click outside modal
    document.getElementById("activeTicketsModal")
        ?.addEventListener("click", function (event) {
            if (event.target === this) {
                closeActiveTickets();
            }
        });

    // Escape key
    document.addEventListener("keydown", function (event) {
        if (event.key === "Escape") {
            closeActiveTickets();
        }
    });

});
