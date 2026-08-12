

CREATE TYPE role AS ENUM ('ADMIN', 'BASE_COMMANDER', 'LOGISTICS_OFFICER');
CREATE TYPE category AS ENUM ('WEAPON', 'VEHICLE', 'AMMUNITION');
CREATE TYPE transfer_status AS ENUM ('PENDING', 'IN_TRANSIT', 'COMPLETED');

CREATE TABLE bases (
    id SERIAL PRIMARY KEY,
    name VARCHAR(120) NOT NULL UNIQUE,
    location VARCHAR(200) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT now()
);

CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(80) NOT NULL UNIQUE,
    password_hash VARCHAR(200) NOT NULL,
    role role NOT NULL,
    base_id INTEGER REFERENCES bases(id) ON DELETE SET NULL,
    created_at TIMESTAMP NOT NULL DEFAULT now()
);
CREATE INDEX idx_users_base_id ON users(base_id);

CREATE TABLE equipment_types (
    id SERIAL PRIMARY KEY,
    name VARCHAR(120) NOT NULL UNIQUE,
    category category NOT NULL
);

CREATE TABLE purchases (
    id SERIAL PRIMARY KEY,
    base_id INTEGER NOT NULL REFERENCES bases(id),
    equipment_type_id INTEGER NOT NULL REFERENCES equipment_types(id),
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    purchased_by INTEGER REFERENCES users(id),
    created_at TIMESTAMP NOT NULL DEFAULT now()
);
CREATE INDEX idx_purchases_base_id ON purchases(base_id);
CREATE INDEX idx_purchases_equipment_type_id ON purchases(equipment_type_id);
CREATE INDEX idx_purchases_created_at ON purchases(created_at);

CREATE TABLE transfers (
    id SERIAL PRIMARY KEY,
    source_base_id INTEGER NOT NULL REFERENCES bases(id),
    destination_base_id INTEGER NOT NULL REFERENCES bases(id),
    equipment_type_id INTEGER NOT NULL REFERENCES equipment_types(id),
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    status transfer_status NOT NULL DEFAULT 'COMPLETED',
    initiated_by INTEGER NOT NULL REFERENCES users(id),
    created_at TIMESTAMP NOT NULL DEFAULT now(),
    CHECK (source_base_id <> destination_base_id)
);
CREATE INDEX idx_transfers_source_base_id ON transfers(source_base_id);
CREATE INDEX idx_transfers_destination_base_id ON transfers(destination_base_id);
CREATE INDEX idx_transfers_equipment_type_id ON transfers(equipment_type_id);
CREATE INDEX idx_transfers_created_at ON transfers(created_at);

CREATE TABLE assignments (
    id SERIAL PRIMARY KEY,
    base_id INTEGER NOT NULL REFERENCES bases(id),
    equipment_type_id INTEGER NOT NULL REFERENCES equipment_types(id),
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    assignee VARCHAR(150) NOT NULL,
    assigned_by INTEGER NOT NULL REFERENCES users(id),
    assigned_at TIMESTAMP NOT NULL DEFAULT now()
);
CREATE INDEX idx_assignments_base_id ON assignments(base_id);
CREATE INDEX idx_assignments_equipment_type_id ON assignments(equipment_type_id);
CREATE INDEX idx_assignments_assigned_at ON assignments(assigned_at);

CREATE TABLE expenditures (
    id SERIAL PRIMARY KEY,
    base_id INTEGER NOT NULL REFERENCES bases(id),
    equipment_type_id INTEGER NOT NULL REFERENCES equipment_types(id),
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    reason VARCHAR(300),
    expended_by INTEGER NOT NULL REFERENCES users(id),
    expended_at TIMESTAMP NOT NULL DEFAULT now()
);
CREATE INDEX idx_expenditures_base_id ON expenditures(base_id);
CREATE INDEX idx_expenditures_equipment_type_id ON expenditures(equipment_type_id);
CREATE INDEX idx_expenditures_expended_at ON expenditures(expended_at);

CREATE TABLE audit_logs (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id),
    action VARCHAR(50) NOT NULL,
    details TEXT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT now()
);
CREATE INDEX idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_action ON audit_logs(action);
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at);

