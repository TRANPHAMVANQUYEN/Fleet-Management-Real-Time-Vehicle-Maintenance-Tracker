<?php
declare(strict_types=1);

final class Validation
{
    // Giữ nguyên mật khẩu và giới hạn byte để bcrypt không cắt ngắn âm thầm.
    public static function password(array $input, string $key, int $minimum = 8): string
    {
        $value = $input[$key] ?? null;
        if (!is_string($value) || mb_strlen($value) < $minimum || strlen($value) > 72 || str_contains($value, "\0")) {
            throw new InvalidArgumentException('Mật khẩu cần ít nhất ' . $minimum . ' ký tự, tối đa 72 byte và không chứa ký tự rỗng.');
        }
        return $value;
    }

    // Kiểm tra chuỗi bắt buộc và giới hạn độ dài, sau đó loại bỏ khoảng trắng hai đầu.
    public static function text(array $input, string $key, int $maximum = 150): string
    {
        $value = trim((string) ($input[$key] ?? ''));
        if ($value === '' || mb_strlen($value) > $maximum) {
            throw new InvalidArgumentException("Trường {$key} bắt buộc và tối đa {$maximum} ký tự.");
        }
        return $value;
    }

    // Kiểm tra số hữu hạn và giá trị tối thiểu được phép.
    public static function number(array $input, string $key, float $minimum = 0): float
    {
        $value = $input[$key] ?? null;
        if (!is_numeric($value) || !is_finite((float) $value) || (float) $value < $minimum) {
            throw new InvalidArgumentException("Trường {$key} phải là số từ {$minimum} trở lên.");
        }
        return (float) $value;
    }

    // Kiểm tra mã định danh là số nguyên dương.
    public static function id(array $input, string $key = 'id'): int
    {
        $value = filter_var($input[$key] ?? null, FILTER_VALIDATE_INT);
        if ($value === false || $value === null || $value < 1) {
            throw new InvalidArgumentException("Mã {$key} không hợp lệ.");
        }
        return $value;
    }

    // Kiểm tra ngày giờ hợp lệ và chuẩn hóa về định dạng lưu trong cơ sở dữ liệu.
    public static function date_time(array $input, string $key): string
    {
        $value = str_replace('T', ' ', self::text($input, $key, 26));
        foreach (['Y-m-d H:i', 'Y-m-d H:i:s', 'Y-m-d'] as $format) {
            $date = DateTimeImmutable::createFromFormat('!' . $format, $value);
            if ($date && $date->format($format) === $value) {
                return $date->format('Y-m-d H:i:s');
            }
        }
        throw new InvalidArgumentException('Ngày giờ không hợp lệ.');
    }

    // Kiểm tra giá trị đầu vào thuộc danh sách lựa chọn được phép.
    public static function choice(array $input, string $key, array $choices): string
    {
        $value = self::text($input, $key);
        if (!in_array($value, $choices, true)) {
            throw new InvalidArgumentException("Giá trị {$key} không hợp lệ.");
        }
        return $value;
    }
}
