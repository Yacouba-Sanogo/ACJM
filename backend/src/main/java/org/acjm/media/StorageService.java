package org.acjm.media;

import org.acjm.config.AcjmProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.nio.file.*;
import java.util.List;
import java.util.Optional;
import java.util.regex.Pattern;

/**
 * Stockage des fichiers téléversés, selon {@code acjm.storage.type} :
 * <ul>
 *   <li>{@code database} (par défaut) : dans la table {@code media_files} de PostgreSQL —
 *       les médias sont conservés même sans disque persistant (Render gratuit + base Aiven) ;</li>
 *   <li>{@code filesystem} : dans le dossier {@code acjm.storage.directory} (disque persistant, volume Docker).</li>
 * </ul>
 * Isolé derrière ce service pour permettre une migration vers S3 / Cloudinary sans impact métier.
 */
@Service
public class StorageService {

    private static final Logger log = LoggerFactory.getLogger(StorageService.class);
    private static final Pattern SAFE_NAME = Pattern.compile("^[a-f0-9-]{36}\\.[a-z0-9]{2,5}$");

    private final boolean inDatabase;
    private final JdbcTemplate jdbc;
    private final Path root;

    public StorageService(AcjmProperties props, JdbcTemplate jdbc) {
        this.jdbc = jdbc;
        this.inDatabase = props.storage().inDatabase();
        if (inDatabase) {
            this.root = null;
            log.info("Stockage des médias : base de données (table media_files)");
        } else {
            this.root = Paths.get(props.storage().directory()).toAbsolutePath().normalize();
            try {
                Files.createDirectories(root);
            } catch (IOException e) {
                throw new UncheckedIOException("Impossible de créer le répertoire de stockage " + root, e);
            }
            log.info("Stockage des médias : dossier {}", root);
        }
    }

    public void store(String fileName, InputStream in) throws IOException {
        if (!isSafe(fileName)) throw new IOException("Nom de fichier invalide");
        if (inDatabase) {
            byte[] bytes = in.readAllBytes();
            jdbc.update("DELETE FROM media_files WHERE file_name = ?", fileName);
            jdbc.update("INSERT INTO media_files (file_name, content, size_bytes) VALUES (?, ?, ?)", fileName, bytes, (long) bytes.length);
        } else {
            Files.copy(in, resolve(fileName).orElseThrow(), StandardCopyOption.REPLACE_EXISTING);
        }
    }

    public Optional<Resource> load(String fileName) {
        if (!isSafe(fileName)) return Optional.empty();
        if (inDatabase) {
            List<byte[]> rows = jdbc.query("SELECT content FROM media_files WHERE file_name = ?", (rs, i) -> rs.getBytes(1), fileName);
            return rows.stream().findFirst().map(ByteArrayResource::new);
        }
        return resolve(fileName).filter(Files::isRegularFile).map(FileSystemResource::new);
    }

    public void delete(String fileName) {
        if (!isSafe(fileName)) return;
        if (inDatabase) {
            jdbc.update("DELETE FROM media_files WHERE file_name = ?", fileName);
            return;
        }
        resolve(fileName).ifPresent(p -> {
            try {
                Files.deleteIfExists(p);
            } catch (IOException ignored) {
                // fichier déjà absent ou verrouillé : sans incidence sur la base
            }
        });
    }

    private static boolean isSafe(String fileName) {
        return fileName != null && SAFE_NAME.matcher(fileName).matches();
    }

    private Optional<Path> resolve(String fileName) {
        Path p = root.resolve(fileName).normalize();
        return p.startsWith(root) ? Optional.of(p) : Optional.empty();
    }
}
