package com.example.tickets_service.config;

import jakarta.annotation.PostConstruct;
import lombok.Getter;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.nio.charset.StandardCharsets;
import java.security.KeyFactory;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.PrivateKey;
import java.security.PublicKey;
import java.security.spec.PKCS8EncodedKeySpec;
import java.security.spec.X509EncodedKeySpec;
import java.util.Base64;

@Component
@Getter
public class QrTokenProperties {

    @Value("${qr.signing-private-key:}")
    private String signingPrivateKeyPem;

    @Value("${qr.signing-public-key:}")
    private String signingPublicKeyPem;

    @Value("${qr.key-id:local-dev}")
    private String keyId;

    @Value("${qr.issuer:train-ticket-manager}")
    private String issuer;

    @Value("${qr.audience:gate}")
    private String audience;

    @Value("${qr.clock-skew-seconds:30}")
    private long clockSkewSeconds;

    @Value("${qr.scan-early-minutes:120}")
    private long scanEarlyMinutes;

    @Value("${qr.scan-late-minutes:30}")
    private long scanLateMinutes;

    @Value("${qr.max-device-clock-skew-seconds:300}")
    private long maxDeviceClockSkewSeconds;

    private PrivateKey privateKey;
    private PublicKey publicKey;
    private boolean ephemeralKey;

    @PostConstruct
    void initializeKeys() {
        try {
            if (hasText(signingPrivateKeyPem) && hasText(signingPublicKeyPem)) {
                privateKey = parsePrivateKey(signingPrivateKeyPem);
                publicKey = parsePublicKey(signingPublicKeyPem);
                ephemeralKey = false;
                return;
            }

            KeyPairGenerator generator = KeyPairGenerator.getInstance("RSA");
            generator.initialize(2048);
            KeyPair pair = generator.generateKeyPair();
            privateKey = pair.getPrivate();
            publicKey = pair.getPublic();
            ephemeralKey = true;
        } catch (Exception ex) {
            throw new IllegalStateException("Unable to initialize QR signing keys", ex);
        }
    }

    public String publicKeyPem() {
        return toPem("PUBLIC KEY", publicKey.getEncoded());
    }

    private PrivateKey parsePrivateKey(String pem) throws Exception {
        byte[] encoded = decodePem(pem, "PRIVATE KEY");
        return KeyFactory.getInstance("RSA").generatePrivate(new PKCS8EncodedKeySpec(encoded));
    }

    private PublicKey parsePublicKey(String pem) throws Exception {
        byte[] encoded = decodePem(pem, "PUBLIC KEY");
        return KeyFactory.getInstance("RSA").generatePublic(new X509EncodedKeySpec(encoded));
    }

    private byte[] decodePem(String pem, String label) {
        String normalized = pem
                .replace("-----BEGIN " + label + "-----", "")
                .replace("-----END " + label + "-----", "")
                .replaceAll("\\s", "");
        return Base64.getDecoder().decode(normalized.getBytes(StandardCharsets.US_ASCII));
    }

    private String toPem(String label, byte[] encoded) {
        String base64 = Base64.getMimeEncoder(64, "\n".getBytes(StandardCharsets.US_ASCII))
                .encodeToString(encoded);
        return "-----BEGIN " + label + "-----\n" + base64 + "\n-----END " + label + "-----";
    }

    private boolean hasText(String value) {
        return value != null && !value.trim().isEmpty();
    }
}
