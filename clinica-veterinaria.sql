-- Avaliação: Sistema de Gestão para uma Clínica Veterinária

DROP DATABASE IF EXISTS clinica_veterinaria;
CREATE DATABASE clinica_veterinaria CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE clinica_veterinaria;

-- 1- TABELA DE USUÁRIOS:

CREATE TABLE usuarios (
    id_usuario INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    email VARCHAR(120) NOT NULL UNIQUE,
    senha_hash VARCHAR(255) NOT NULL,
    perfil VARCHAR(30) NOT NULL DEFAULT 'atendente'
);


-- 2- TABELA DE TUTORES (com CPF criptografado):

CREATE TABLE tutores (
    id_tutor INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    cpf_criptografado VARBINARY(255) NOT NULL,
    telefone VARCHAR(20) NOT NULL,
    email VARCHAR(120)
);

-- 3- TABELA DE PETS:

CREATE TABLE pets (
    id_pet INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(80) NOT NULL,
    especie VARCHAR(50) NOT NULL,
    raca VARCHAR(60),
    idade INT,
    id_tutor INT NOT NULL,
    CONSTRAINT fk_pet_tutor FOREIGN KEY (id_tutor) REFERENCES tutores(id_tutor)
);


-- 4- TABELA DE AGENDAMENTOS:

CREATE TABLE agendamentos (
    id_agendamento INT AUTO_INCREMENT PRIMARY KEY,
    data_agendamento DATETIME NOT NULL,
    motivo VARCHAR(150) NOT NULL,
    situacao VARCHAR(30) NOT NULL DEFAULT 'Agendado',
    id_pet INT NOT NULL,
    CONSTRAINT fk_agendamento_pet FOREIGN KEY (id_pet) REFERENCES pets(id_pet)
);

-- 5- CADASTROS INICIAIS: 

INSERT INTO usuarios (nome, email, senha_hash, perfil) VALUES
('Dra. Camila Farias', 'camila@vetclinica.com', '1234', 'veterinario'),
('Lucas Soares', 'lucas@vetclinica.com', '1234', 'atendente'),
('Fernanda Araújo', 'fernanda@vetclinica.com', '1234', 'admin');

-- 5.1- Tutores:

INSERT INTO tutores (nome, cpf_criptografado, telefone, email) VALUES
('Mariana Souza', AES_ENCRYPT('12345678901', 'chave_secreta_clinica_2026'), '(11) 98765-4321', 'mariana@gmail.com'),
('Carlos Almeida', AES_ENCRYPT('98765432100', 'chave_secreta_clinica_2026'), '(11) 91234-5678', 'carlos@gmail.com'),
('Beatriz Santos', AES_ENCRYPT('45678912399', 'chave_secreta_clinica_2026'), '(11) 99876-5432', 'beatriz@gmail.com');

-- 5.2-  Pets: 

INSERT INTO pets (nome, especie, raca, idade, id_tutor) VALUES
('Thor', 'Cachorro', 'Golden Retriever', 3, 1),
('Lola', 'Gato', 'Siamês', 2, 2),
('Pablo', 'Cachorro', 'Chiuaua', 5, 3);

-- 5.4- Agendamentos:

INSERT INTO agendamentos (data_agendamento, motivo, status, id_pet) VALUES
('2026-12-03 14:30:00', 'Vacinação', 'Agendado', 1),
('2026-12-01 09:00:00', 'Consulta', 'Agendado', 2),
('2026-12-05 16:00:00', 'Exame dermatológico', 'Agendado', 3);