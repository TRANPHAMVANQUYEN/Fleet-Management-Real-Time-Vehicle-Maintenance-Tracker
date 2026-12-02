<?php
declare(strict_types=1);

abstract class BaseModel
{
    // Lưu kết nối PDO dùng chung cho các thao tác của model.
    public function __construct(protected PDO $database)
    {
    }

    // Thực hiện truy vấn có tham số và trả về danh sách bản ghi.
    protected function rows(string $sql, array $parameters = []): array
    {
        $statement = $this->database->prepare($sql);
        $statement->execute($parameters);
        return $statement->fetchAll();
    }

    // Thực hiện câu lệnh SQL có tham số để cập nhật dữ liệu.
    protected function execute(string $sql, array $parameters = []): void
    {
        $statement = $this->database->prepare($sql);
        $statement->execute($parameters);
    }

    // Thực hiện nhóm thao tác trong giao dịch và hoàn tác khi có lỗi.
    protected function transaction(callable $operation): mixed
    {
        $this->database->beginTransaction();
        try {
            $result = $operation();
            $this->database->commit();
            return $result;
        } catch (Throwable $error) {
            $this->database->rollBack();
            throw $error;
        }
    }

    // Ghi nhật ký người thực hiện, hành động và bản ghi bị tác động.
    protected function audit(int $user_id, string $action, string $table, int $record_id): void
    {
        $this->execute('INSERT INTO nhat_ky_he_thong (ma_tai_khoan, hanh_dong, bang_du_lieu, ma_ban_ghi) VALUES (?, ?, ?, ?)',
            [$user_id, $action, $table, $record_id]);
    }

    // Lấy thông tin xe theo mã và khóa bản ghi khi cần cập nhật an toàn.
    protected function vehicle(int $vehicle_id, bool $lock = true): array
    {
        $rows = $this->rows('SELECT * FROM xe WHERE ma = ?' . ($lock ? ' FOR UPDATE' : ''), [$vehicle_id]);
        if (!$rows) {
            throw new InvalidArgumentException('Không tìm thấy phương tiện.');
        }
        return $rows[0];
    }
}
