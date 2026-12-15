package org.acjm.media;

import org.acjm.config.AcjmProperties;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.nio.file.*;
import java.util.Optional;
import java.util.regex.Pattern;

/**
 * Stockage des fichiers sur disque (disque persistant Render, volume Docker).
 * Isolé derrière ce service pour permettre une migration vers S3 / Cloudinary sans impact métier.
 */
@Service
public class StorageService {

    private static final Pattern SAFE_NAME = Pattern.compile("^[a-f0-9-]{36}\\.[a-z0-9]{2,5}$");
    private final Path root;

    public StorageService(AcjmProperties props) {
        this.root = Paths.get(props.storage().directory()).toAbsolutePath().normalize();
        try {
            Files.createDirectories(root);
        } catch (IOException e) {
            throw new UncheckedIOException("Impossible de créer le répertoire de stockage " + root, e);
        }
    }

    public void store(String fileName, InputStream in) throws IOException {
        Path target = resolve(fileName).orElseThrow(() -> new IOException("Nom de fichier invalide"));
        Files.copy(in, target, StandardCopyOption.REPLACE_EXISTING);
    }

    public Optional<Resource> load(String fileName) {
        return resolve(fileName).filter(Files::isRegularFile).map(FileSystemResource::new);
    }

    public void delete(String fileName) {
        resolve(fileName).ifPresent(p -> {
            try {
                Files.deleteIfExists(p);
            } catch (IOException ignored) {
                // fichier déjà absent ou verrouillé : sans incidence sur la base
            }
        });
    }

    private Optional<Path> resolve(String fileName) {
        if (fileName == null || !SAFE_NAME.matcher(fileName).matches()) return Optional.empty();
        Path p = root.resolve(fileName).normalize();
        return p.startsWith(root) ? Optional.of(p) : Optional.empty();
    }
}
