import { z } from "zod";

/** 닉네임 중복 비교용 키: 앞뒤 공백 제거, 유니코드 NFC, 소문자 */
export function nicknameKey(nickname: string) {
  return nickname.trim().normalize("NFC").toLowerCase();
}

export const nicknameSchema = z
  .string()
  .transform((s) => s.trim().normalize("NFC"))
  .pipe(
    z
      .string()
      .min(2, "닉네임은 2자 이상이에요.")
      .max(12, "닉네임은 12자까지예요.")
      .regex(/^[가-힣a-zA-Z0-9]+$/, "닉네임은 한글, 영문, 숫자만 쓸 수 있어요."),
  );

export const pinSchema = z.string().regex(/^\d{4}$/, "비밀번호는 숫자 4자리예요.");

/** 폼 오류 상태 (useActionState용) */
export type FormState = { error?: string; ok?: string } | undefined;
