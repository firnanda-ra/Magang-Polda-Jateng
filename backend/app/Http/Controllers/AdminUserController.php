<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Validator;

class AdminUserController extends Controller
{
    /**
     * Daftar semua akun admin yang ada.
     * Endpoint ini sendiri sudah dilindungi middleware ['auth:sanctum','admin']
     * di routes/api.php, jadi cuma admin yang login yang bisa mengaksesnya.
     */
    public function index()
    {
        $admins = User::where('role', 'admin')
            ->orderBy('created_at', 'desc')
            ->get(['id', 'name', 'email', 'created_at']);

        return response()->json([
            'status' => 'success',
            'data'   => $admins
        ]);
    }

    /**
     * Admin yang sedang login membuat akun admin baru.
     * Ini pengganti "masukin manual ke database" — cukup dilakukan sekali
     * lewat seeder buat admin PERTAMA, admin berikutnya dibuat lewat sini.
     */
    public function store(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'name'     => 'required|string|max:255',
            'email'    => 'required|string|email|max:255|unique:users',
            'password' => 'required|string|min:6',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'errors' => $validator->errors()
            ], 400);
        }

        $admin = User::create([
            'name'     => $request->name,
            'email'    => $request->email,
            'password' => $request->password, // otomatis di-hash lewat cast 'hashed' di Model User
            'role'     => 'admin',
        ]);

        return response()->json([
            'status'  => 'success',
            'message' => 'Akun admin baru berhasil dibuat',
            'data'    => $admin->only(['id', 'name', 'email'])
        ], 201);
    }

    /**
     * Hapus akun admin. Ada 2 pengaman:
     * - Admin tidak bisa menghapus akunnya sendiri (biar gak kekunci keluar).
     * - Admin terakhir yang tersisa tidak bisa dihapus (biar sistem selalu
     *   punya minimal 1 admin yang bisa login).
     */
    public function destroy($id)
    {
        $target = User::where('role', 'admin')->findOrFail($id);

        if ($target->id === Auth::id()) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Anda tidak bisa menghapus akun Anda sendiri'
            ], 400);
        }

        $jumlahAdmin = User::where('role', 'admin')->count();

        if ($jumlahAdmin <= 1) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Tidak bisa menghapus admin terakhir yang tersisa'
            ], 400);
        }

        $target->delete();

        return response()->json([
            'status'  => 'success',
            'message' => 'Akun admin berhasil dihapus'
        ]);
    }
}
