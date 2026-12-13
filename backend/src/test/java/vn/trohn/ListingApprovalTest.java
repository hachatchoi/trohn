package vn.trohn;

import jakarta.servlet.http.Cookie;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.web.server.ResponseStatusException;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class ListingApprovalTest {
    private final JdbcTemplate db = mock(JdbcTemplate.class);
    private final Actions actions = new Actions(db, new Accounts(db));
    private final MockHttpServletRequest request = new MockHttpServletRequest();
    private final Actions.Decision approval = new Actions.Decision("Đang hiển thị", null, 3L);

    private void signIn(String role) {
        request.setCookies(new Cookie("trohn_session", "demo-token"));
        when(db.queryForList(contains("a.vaiTro role"), eq(Accounts.digest("demo-token"))))
            .thenReturn(List.of(Map.of("id", "7", "role", role)));
    }

    private void expectFailure(int status) {
        var error = assertThrows(ResponseStatusException.class, () -> actions.moderate(42L, approval, request));
        assertEquals(status, error.getStatusCode().value());
    }

    @Test
    void anonymousCannotApprove() {
        expectFailure(401);
        verify(db, never()).update(anyString(), any(Object[].class));
    }

    @ParameterizedTest
    @ValueSource(strings = {"CHU_TRO", "KHACH_THUE"})
    void nonAdminCannotApprove(String role) {
        signIn(role);
        expectFailure(403);
        verify(db, never()).update(anyString(), any(Object[].class));
    }

    @Test
    void adminApprovesPendingListingAndRecordsActor() {
        signIn("ADMIN");
        when(db.update(startsWith("UPDATE TinDang"), eq("DANG_HIEN_THI"), isNull(),
                eq(42L), eq(3L), eq("CHO_DUYET"))).thenReturn(1);
        actions.moderate(42L, approval, request);
        verify(db).update(startsWith("INSERT INTO NhatKyXuLy"), eq("7"), eq(42L),
            eq("DUYET_TIN"), eq("CHO_DUYET"), eq("DANG_HIEN_THI"), isNull(), eq(3L));
    }

    @Test
    void staleApprovalDoesNotCreateAuditEntry() {
        signIn("ADMIN");
        expectFailure(409);
        verify(db, never()).update(startsWith("INSERT INTO NhatKyXuLy"), any(Object[].class));
    }
}
