<?php

namespace App\Models;

use App\Models\Concerns\Auditable;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use Auditable, HasApiTokens, HasFactory, Notifiable;

    public static string $module = 'admin';

    protected $fillable = [
        'name', 'email', 'password', 'role', 'filiale_id', 'parent_id', 'modules',
        'lecture_seule', 'actif', 'expire_le', 'telephone', 'poste',
    ];

    protected $hidden = ['password', 'remember_token', 'filiale', 'parent'];

    protected $appends = ['filiale_nom', 'role_label', 'modules_effectifs', 'est_sous_utilisateur'];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'last_login_at' => 'datetime:Y-m-d\TH:i:s',
            'password' => 'hashed',
            'modules' => 'array',
            'lecture_seule' => 'boolean',
            'actif' => 'boolean',
            'expire_le' => 'date:Y-m-d',
        ];
    }

    public function filiale(): BelongsTo
    {
        return $this->belongsTo(Filiale::class);
    }

    public function parent(): BelongsTo
    {
        return $this->belongsTo(User::class, 'parent_id');
    }

    public function sousUtilisateurs(): HasMany
    {
        return $this->hasMany(User::class, 'parent_id');
    }

    public function employe(): HasOne
    {
        return $this->hasOne(Employe::class);
    }

    public function notificationsApp(): HasMany
    {
        return $this->hasMany(AppNotification::class);
    }

    public function isSuperAdmin(): bool
    {
        return in_array($this->role, ['super_admin', 'dg'], true) && ! $this->parent_id;
    }

    /**
     * Modules accessibles : ceux du rôle (ou la liste personnalisée), et pour un
     * sous-utilisateur, jamais plus que ceux de son compte parent.
     */
    public function modulesEffectifs(): array
    {
        $all = array_keys(config('erp.modules'));
        $roleModules = config("erp.roles.{$this->role}.modules", []);
        $mine = $this->modules ?? $roleModules;
        $mine = in_array('*', $mine, true) ? $all : array_values(array_intersect($all, $mine));

        if ($this->parent_id && $this->parent) {
            $mine = array_values(array_intersect($mine, $this->parent->modulesEffectifs()));
        }

        return $mine;
    }

    public function canAccess(string $module): bool
    {
        return in_array($module, $this->modulesEffectifs(), true);
    }

    public function estActif(): bool
    {
        if (! $this->actif) {
            return false;
        }
        if ($this->expire_le && $this->expire_le->isPast()) {
            return false;
        }

        return ! $this->parent_id || ($this->parent && $this->parent->estActif());
    }

    public function getFilialeNomAttribute(): ?string
    {
        return $this->filiale?->nom;
    }

    public function getRoleLabelAttribute(): string
    {
        return config("erp.roles.{$this->role}.label", $this->role);
    }

    public function getModulesEffectifsAttribute(): array
    {
        return $this->modulesEffectifs();
    }

    public function getEstSousUtilisateurAttribute(): bool
    {
        return (bool) $this->parent_id;
    }
}
