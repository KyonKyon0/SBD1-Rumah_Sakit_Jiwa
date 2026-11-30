export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      dr: {
        Row: {
          id_dr: number
          nama: string
          no_str: string
          no_telp: string | null
          sps: string | null
        }
        Insert: {
          id_dr?: number
          nama: string
          no_str: string
          no_telp?: string | null
          sps?: string | null
        }
        Update: {
          id_dr?: number
          nama?: string
          no_str?: string
          no_telp?: string | null
          sps?: string | null
        }
        Relationships: []
      }
      pmrks: {
        Row: {
          cttn: string | null
          dgns: string
          id_dr: number
          id_pmrks: number
          id_psn: number
          tgl: string
        }
        Insert: {
          cttn?: string | null
          dgns: string
          id_dr: number
          id_pmrks?: number
          id_psn: number
          tgl?: string
        }
        Update: {
          cttn?: string | null
          dgns?: string
          id_dr?: number
          id_pmrks?: number
          id_psn?: number
          tgl?: string
        }
        Relationships: [
          {
            foreignKeyName: "pmrks_id_dr_fkey"
            columns: ["id_dr"]
            isOneToOne: false
            referencedRelation: "dr"
            referencedColumns: ["id_dr"]
          },
          {
            foreignKeyName: "pmrks_id_psn_fkey"
            columns: ["id_psn"]
            isOneToOne: false
            referencedRelation: "psn"
            referencedColumns: ["id_psn"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          full_name: string
          id: string
          id_dr: number | null
          role: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          full_name: string
          id: string
          id_dr?: number | null
          role?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string
          id?: string
          id_dr?: number | null
          role?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_id_dr_fkey"
            columns: ["id_dr"]
            isOneToOne: false
            referencedRelation: "dr"
            referencedColumns: ["id_dr"]
          },
        ]
      }
      psn: {
        Row: {
          almt: string | null
          id_psn: number
          jns_klmn: string | null
          ktk_wli: string | null
          nma: string
          tgl_lhr: string | null
          tgl_msk: string
        }
        Insert: {
          almt?: string | null
          id_psn?: number
          jns_klmn?: string | null
          ktk_wli?: string | null
          nma: string
          tgl_lhr?: string | null
          tgl_msk?: string
        }
        Update: {
          almt?: string | null
          id_psn?: number
          jns_klmn?: string | null
          ktk_wli?: string | null
          nma?: string
          tgl_lhr?: string | null
          tgl_msk?: string
        }
        Relationships: []
      }
      rsp: {
        Row: {
          dss: string | null
          id_pmrks: number
          id_rsp: number
          ket: string | null
          nm_obt: string
        }
        Insert: {
          dss?: string | null
          id_pmrks: number
          id_rsp?: number
          ket?: string | null
          nm_obt: string
        }
        Update: {
          dss?: string | null
          id_pmrks?: number
          id_rsp?: number
          ket?: string | null
          nm_obt?: string
        }
        Relationships: [
          {
            foreignKeyName: "rsp_id_pmrks_fkey"
            columns: ["id_pmrks"]
            isOneToOne: false
            referencedRelation: "pmrks"
            referencedColumns: ["id_pmrks"]
          },
        ]
      }
      s_trp: {
        Row: {
          cat_prog: string | null
          id_psn: number
          id_trp: number
          jns_trp: string | null
          nm_trps: string | null
          tgl: string
        }
        Insert: {
          cat_prog?: string | null
          id_psn: number
          id_trp?: number
          jns_trp?: string | null
          nm_trps?: string | null
          tgl?: string
        }
        Update: {
          cat_prog?: string | null
          id_psn?: number
          id_trp?: number
          jns_trp?: string | null
          nm_trps?: string | null
          tgl?: string
        }
        Relationships: [
          {
            foreignKeyName: "s_trp_id_psn_fkey"
            columns: ["id_psn"]
            isOneToOne: false
            referencedRelation: "psn"
            referencedColumns: ["id_psn"]
          },
        ]
      }
      login_logs: {
        Row: {
          created_at: string
          email: string
          id: number
          ip_address: string | null
          location: string | null
          reason: string | null
          status: string
          user_agent: string | null
        }
        Insert: {
          created_at?: string
          email: string
          id?: number
          ip_address?: string | null
          location?: string | null
          reason?: string | null
          status: string
          user_agent?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: number
          ip_address?: string | null
          location?: string | null
          reason?: string | null
          status?: string
          user_agent?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      create_pemeriksaan_with_resep: {
        Args: {
          p_cttn: string
          p_dgns: string
          p_id_dr: number
          p_id_psn: number
          p_resep: Json
          p_tgl: string
        }
        Returns: number
      }
      get_my_role: { Args: never; Returns: string }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
