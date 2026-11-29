import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('artworks')
export class Artwork {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'smallint' })
  width!: number;

  @Column({ type: 'smallint' })
  height!: number;

  @Column({ type: 'jsonb' })
  palette!: string[];

  /** Base64url of one byte per cell; see pixel-data.ts. */
  @Column({ type: 'text' })
  pixels!: string;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date;
}
